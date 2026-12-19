# Which college would you choose?

[Open the interactive 2026 guide](https://xjli1972.github.io/College-ranking/) · [Download the ranking](docs/ranking.csv) · [Read the method and sources](METHODOLOGY.md)

A student has two admission letters. One comes from a research university with hundreds of courses in her field. The other comes from a liberal arts college where she could work closely with a professor from her first year. Which offer should she take?

Separate league tables can tell her where each school stands among its peers. They leave her to compare the offers herself. She still has to weigh four years of tuition, where she wants to live and what she hopes to do after graduation.

This guide puts **338 U.S. colleges on one scale**. It starts with a question families often ask people who faced a similar decision. When students could attend either school, which one did they choose?

Those choices give us a starting point. Your priorities determine how much they count.

## Try it with two schools

1. Open the [guide](https://xjli1972.github.io/College-ranking/) and choose **Compare colleges**. Pick any two of the 338 schools.
2. Open **Adjust weights**. Give more weight to the factors that matter to you, then select **Apply weights**.
3. Try **Without AI** to see how much the editorial judgments affect the published order.
4. Download your ranking. The file includes all 338 colleges and the weights you used.

Each change recalculates the full field before selecting the top 100. Your preferences stay in the browser tab. The page needs no account, model subscription or external data request to run.

## What goes into the ranking?

| Factor | Published weight | What it tells you |
|---|---:|---|
| Cross-yield | 50% | How often the model expects students to choose a school against 337 alternatives, giving each opponent equal weight. |
| Prestige | 20% | How consistently a school places in its category, with a smaller contribution from public favorability. |
| Education quality | 20% | What students report about learning opportunities, alongside completion, retention and faculty access. |
| Artificial intelligence (AI) judgment | 10% | An editorial assessment of conflicting evidence, gaps in coverage and selected comparisons. |

A simple example shows why the weights matter. The Massachusetts Institute of Technology leads Princeton under the published weights. Put 40% on choice, 20% on prestige, 40% on education and zero on AI judgment. Princeton moves ahead. The colleges stayed the same. The question changed.

### What AI contributes

AI helped compare conflicting evidence and write explanations for the 100 published profiles. The guide also includes a **fixed editorial score** that you can turn off. No model runs when you open the page.

The editorial score reflects value judgments. The published ranking deliberately ties Amherst with Williams and Berkeley with Los Angeles. Some adjustments reflect a preferred ordering among peers. They do not prove a statistical tie or correct every bias. The [method](METHODOLOGY.md) explains the 13 exceptions and the common score for the other 325 schools.

Only 42 schools have direct comparisons in the underlying pair sample. The others rely on published preference studies. The side-by-side percentages are model estimates. They cannot reveal the aid offer, academic program or personal reasons behind an individual choice.

## Make your own copy

Open [docs/index.html](docs/index.html) in a browser after cloning. It works offline. To generate a new HTML report and a comma-separated values (CSV) file, use Python 3.9 or later. The script uses only the standard library.

```sh
git clone https://github.com/xjli1972/College-ranking.git
cd College-ranking
python3 rank.py
```

Open `build/index.html` or `build/ranking.csv`. On Windows, use `py -3` in place of `python3`.

The four numbers follow the table order above. Relative weights work, so `5 2 2 1` gives the same ranking as `50 20 20 10`.

```sh
# Emphasize education and remove editorial influence
python3 rank.py --weights 40 20 40 0 --out build/education

# Study preference alone
python3 rank.py --weights 100 0 0 0 --out build/choice
```

For repeat use, edit [weights.json](weights.json) or pass `--config path/to/my-weights.json`. The script rejects negative, nonfinite and all-zero weights. New builds replace the two generated files in the selected output folder. Keep different scenarios in separate folders.

The public [score snapshot](data/scores.csv) lets you reproduce the final scoring step. It contains project estimates and fitted strengths. The underlying source tables and individual comparison archive remain with their providers. See [METHODOLOGY.md](METHODOLOGY.md) for provenance, assumptions and limits.

## Before making a decision

**For personal, noncommercial research only.** Use the ranking to decide what to investigate. Ask each school what you would pay after grants, whether your aid renews and when you can enter your intended major. Ask a current student how often required classes fill up. Those answers may matter more than a few places in a national ranking.

This independent project provides no individualized admissions, education, financial or legal advice. No college or data provider sponsors or endorses it. Verify costs, programs, accreditation and outcomes with the institutions. You are responsible for your own decisions.

The authors provide the guide as is, without guarantees of accuracy, completeness, fitness or outcomes. To the extent permitted by law, the authors and contributors disclaim liability for decisions, expenses or losses arising from its use.

## Reuse and development

The [BSD Zero Clause License](LICENSE) covers the original software. The original report, derived scores, profiles and illustration carry a [Creative Commons Attribution-NonCommercial 4.0 license](https://creativecommons.org/licenses/by-nc/4.0/) to the extent the author holds rights. The fonts and third-party sources have separate terms. See [NOTICES.md](NOTICES.md) before sharing an adaptation.

Run `python3 -m unittest discover -s tests` to check the calculations. To rebuild the published page from the reference weights, run `python3 rank.py --weights 50 20 20 10 --out docs`. GitHub Pages serves `docs/` on the main branch.
