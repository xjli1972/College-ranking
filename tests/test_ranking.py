"""Regression, reproducibility and publication checks. No network or extra packages."""
import csv
import io
import json
import tempfile
import unittest
from pathlib import Path

import rank


class RankingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.schools = rank.read_scores()
        cls.reference = rank.rank(cls.schools, rank.REFERENCE)

    def test_snapshot(self):
        self.assertEqual(len(self.reference), 338)
        self.assertEqual([r["campus"] for r in self.reference[:5]],
                         [166683, 186131, 166027, 243744, 130794])
        for r in self.reference:
            score = (5*r["cross_yield"] + 2*r["prestige"] + 2*r["education"] + r["ai_judgment"]) / 10
            self.assertAlmostEqual(score, r["score"], places=8)
            self.assertEqual(r["rank"], 1+sum(t["score"] > r["score"] for t in self.reference))
        self.assertEqual([r["rank"] for r in self.reference[:20]],
                         [1,2,3,4,5,6,7,8,9,10,10,12,13,14,15,16,17,18,18,20])

    def test_same_ratio(self):
        self.assertEqual(self.reference, rank.rank(self.schools, [5,2,2,1]))

    def test_entire_pool_changes(self):
        edited = rank.rank(self.schools, [0,0,1,0])
        self.assertEqual(len(edited),338)
        self.assertNotEqual({s["campus"] for s in edited[:100]},
                            {s["campus"] for s in self.reference[:100]})
        for r in edited:
            self.assertAlmostEqual(r["score"],r["education"],places=8)

    def test_no_ai(self):
        results = rank.rank(self.schools, [50,20,20,0])
        self.assertEqual(next(r["rank"] for r in results if r["college"]=="Williams College"),29)
        self.assertNotEqual(results[9]["score"],results[10]["score"])

    def test_invalid_weights(self):
        for weights in ([],[1,2,3],[0]*4,[1,-1,1,1],[1,float("nan"),1,1],
                        [1,1,1,float("inf")],[True,1,1,1],["50",20,20,10]):
            with self.subTest(weights=weights), self.assertRaises(ValueError):
                rank.validate(weights)

    def test_custom_build(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            weights = [4,2,4,0]
            result = rank.build(out, weights)
            self.assertEqual(result[0]["college"], "Princeton University")
            data = list(csv.DictReader(io.StringIO((out/"ranking.csv").read_text(encoding="utf8"))))
            self.assertEqual(len(data),338)
            self.assertEqual(float(data[0]["weight_education"]),.4)
            self.assertIn('"initial":[4,2,4,0]',(out/"index.html").read_text(encoding="utf8"))

    def test_published_artifacts(self):
        docs = rank.ROOT/"docs"
        report = rank.report(self.schools, rank.REFERENCE)
        self.assertEqual(report.encode(),(docs/"index.html").read_bytes())
        self.assertEqual(rank.as_csv(self.reference,rank.REFERENCE).encode(),
                         (docs/"ranking.csv").read_bytes())
        self.assertNotIn('<script src=',report)
        self.assertNotIn("file://",report)
        self.assertNotIn('/Users/',report)
        self.assertNotIn('/private/tmp/',report)
        self.assertNotIn('@@',report)
        self.assertEqual(len(json.loads((rank.ROOT/"data/profiles.json").read_text(encoding="utf8"))),100)


if __name__ == '__main__':
    unittest.main()
