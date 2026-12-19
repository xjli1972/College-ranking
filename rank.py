"""Build a standalone college guide and ranking CSV. Python 3.9+, standard library only."""

import argparse
import base64
import csv
import io
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FACTORS = ("cross_yield", "prestige", "education", "ai_judgment")
REFERENCE = (50, 20, 20, 10)


def validate(values):
    """Accept relative weights. Normalizing allows ratios such as 5, 2, 2, 1."""
    if len(values) != 4 or any(type(v) not in (float, int) for v in values):
        raise ValueError("Supply four numeric weights.")
    if any(not math.isfinite(v) or v < 0 for v in values):
        raise ValueError("Each weight must be finite and nonnegative.")
    total = sum(values)
    if total <= 0 or not math.isfinite(total):
        raise ValueError("Weights must have a positive, finite sum.")
    return tuple(v / total for v in values)


def read_weights(path):
    obj = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(obj, dict) or set(obj) != set(FACTORS):
        raise ValueError("Expected exactly these keys: " + ", ".join(FACTORS))
    return [obj[k] for k in FACTORS]


def read_scores():
    with (ROOT / "data/scores.csv").open(encoding="utf-8-sig", newline="") as file:
        rows = list(csv.DictReader(file))
    for row in rows:
        row["campus"] = int(row["campus"])
        row["observed_pairs"] = int(row["observed_pairs"])
        for key in (*FACTORS, "strength"):
            value = float(row[key])
            if not math.isfinite(value) or (key in FACTORS and not 0 <= value <= 100):
                raise ValueError(f"Invalid {key} at campus {row['campus']}")
            row[key] = value
    if len(rows) != 338 or len({r["campus"] for r in rows}) != len(rows):
        raise ValueError("The 2026 snapshot must contain 338 distinct campuses.")
    return rows


def rank(rows, weights):
    """Recompute the whole field. Quantize only to remove floating-point tie noise."""
    fractions = validate(weights)
    result = []
    for row in rows:
        score = sum(row[key] * fraction for key, fraction in zip(FACTORS, fractions))
        result.append(dict(row, score=round(score, 9)))
    result.sort(key=lambda r: (-r["score"], r["college"]))
    for pos, row in enumerate(result, 1):
        if pos == 1 or row["score"] != result[pos - 2]["score"]:
            place = pos
        row["rank"] = place
    return result


def as_csv(rows, weights):
    output = io.StringIO()
    header = ["rank", "college", "city", "state", "score", *FACTORS, "campus"]
    keys = ["weight_" + k for k in FACTORS]
    writer = csv.DictWriter(output, header + keys, extrasaction="ignore", lineterminator="\n")
    writer.writeheader()
    fractions = dict(zip(keys, validate(weights)))
    for row in rows:
        writer.writerow({**row, **fractions})
    return output.getvalue()


def inline(obj):
    # The snapshot and profiles are data even if they contain HTML delimiters.
    return json.dumps(obj, ensure_ascii=False, allow_nan=False, separators=(",", ":")).replace("<", "\\u003c")


def report(rows, weights):
    def text(name):
        return (ROOT / name).read_text(encoding="utf-8")

    def binary(name):
        return base64.b64encode((ROOT / "assets" / name).read_bytes()).decode("ascii")

    profiles = json.loads(text("data/profiles.json"))
    expected = {str(row["campus"]) for row in rank(rows, REFERENCE)[:100]}
    if set(profiles) != expected or not all(profiles.values()):
        raise ValueError("Every reference top-100 campus needs one profile.")
    css = text("site/design.css")
    for token, filename in (("newsreader", "CampusDisplay.woff2"),
                            ("sourcesans3", "CampusText.woff2"), ("art", "campus.webp")):
        css = css.replace(f"@@{token}@@", binary(filename))
    # Normalize integral command-line floats to match numbers from weights.json.
    initial = [int(w) if float(w).is_integer() else w for w in weights]
    data = {"schools": rows, "initial": initial, "reference": REFERENCE, "profiles": profiles}
    page = text("site/page.html").replace("@@CSS@@", css)
    page = page.replace("@@APP@@", text("site/app.js")).replace("@@DATA@@", inline(data))
    for name in ("Newsreader", "SourceSans3"):
        page = page.replace(f"@@{name}@@", text(f"assets/{name}-OFL.txt"))
    if "@@" in page:
        raise ValueError("Unresolved template marker.")
    return page


def build(out, weights):
    rows = read_scores()
    results = rank(rows, weights)
    html = report(rows, weights)
    out.mkdir(parents=True, exist_ok=True)
    for name, content in [("index.html", html), ("ranking.csv", as_csv(results, weights))]:
        (out / name).write_bytes(content.encode("utf-8"))
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--weights", nargs=4, type=float, metavar=("CHOICE", "PRESTIGE", "EDUCATION", "AI"),
                       help="four nonnegative relative weights, e.g. 40 20 40 0")
    group.add_argument("--config", type=Path, default=ROOT / "weights.json", help="weight JSON file")
    parser.add_argument("--out", type=Path, default=ROOT / "build", help="output folder (default: build)")
    args = parser.parse_args()
    try:
        weights = args.weights if args.weights is not None else read_weights(args.config)
        validate(weights)
        rows = build(args.out, weights)
    except (ValueError, OSError, OverflowError) as err:
        parser.error(str(err))
    for row in rows[:5]:
        print(f"{row['rank']:>3}  {row['score']:>6.2f}  {row['college']}")
    print(f"{len(rows)} colleges. Open {args.out / 'index.html'} or {args.out / 'ranking.csv'}.")


if __name__ == "__main__":
    main()
