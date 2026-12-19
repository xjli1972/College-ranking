# Scoring and evidence

This edition compares 338 U.S. colleges. It combines research universities, liberal arts colleges and other four-year institutions on one scale. The public data start at the factor scores. Anyone can check the arithmetic and change the weights. Reconstructing those inputs from the original studies requires separate access to the providers’ materials.

## Reproduce a ranking

1. Read the four scores for each campus in [data/scores.csv](data/scores.csv). Each score ranges from zero to 100.
2. Divide each weight by the sum of all weights. Multiply each factor score by its share and add the products.
3. Sort all 338 totals from highest to lowest. Treat scores equal to nine decimal places as ties to avoid floating-point noise.
4. Assign one plus the number of strictly higher totals. Alphabetize tied colleges. Display the first 100 rows, retaining the entire field in the export.

The published shares are 0.50 for cross-yield, 0.20 for prestige, 0.20 for education and 0.10 for AI judgment. The interface displays two decimals. A tie at the cutoff can extend beyond the displayed list. Use the download to see all tied schools.

The Python and browser calculators recompute the entire field. Neither contacts an AI service, fits a new preference model or downloads current admissions records. A custom build explains each school’s contributions under those weights. The [100 editorial profiles](data/profiles.json) describe only the published scenario.

## What the inputs mean

| Column | Meaning |
|---|---|
| `campus` | U.S. Department of Education campus identifier. |
| `college`, `city`, `state`, `sector`, `type` | Display name, location and classification. These earn no points. |
| `cross_yield` | Average modeled preference across the other 337 schools, on a 0–100 scale. |
| `strength` | Fitted preference parameter. The pair view applies the logistic function to the first strength minus the second. |
| `observed_pairs` | Number of direct opponents in the input sample. Zero means the model relied on published preference rankings. |
| `prestige` | Long-term category standing and public favorability. |
| `education` | Learning opportunities, graduation, retention and faculty access. |
| `ai_judgment`, `judgment_rule`, `judgment_reason` | Fixed editorial score, applicable judgment and explanation. |

### Choice

Cross-yield asks which school students selected when they held two offers. Ordinary yield measures how many admitted students enrolled, without regard to their other offers. Cost, aid, residency, academic interests and geography all influence the observed decisions.

The pool includes operating public or nonprofit institutions that primarily grant bachelor’s degrees and report completion and retention. The broad index contributed 331 matches. The academic study supplied 109 matches, including seven additional schools. Both sources cover 102 schools. The study's ambiguous Wheaton College entry had no unique campus match.

The model combines eligible broad-index positions and the academic study’s matriculation ranks. Subtract each position from 338.5, divide by 338 and take the log odds. Use twice the weight on the broad list when both cover the school. Otherwise use the one available source.

A Bradley–Terry model updates the initial strengths using 758 pairs. It fits reported shares by minimizing weighted binary cross-entropy plus half the sum of squared departures from those starting strengths. Each pair’s weight is the square of 40 divided by the reported 95% interval width in percentage points, bounded between 0.25 and 4.

Only 42 schools have direct comparisons. The other 296 keep their starting strengths. The public pair view predicts a share from the two fitted strengths. Some pairs have little or no direct evidence. An estimate does not represent an observed enrollment rate. The two Parchment-based sources may overlap.

### Prestige and education

The standing measure uses the median available category rank from the 2018 through 2027 editions, with at least three matches. Divide 5,000 by 49 plus that median. A missing history receives rank 150. This affects 129 schools and can penalize regional or specialist institutions. Treating equal positions in different categories alike is a judgment call.

Standing supplies five-sixths of prestige. Public favorability supplies the remaining sixth. The public survey covers 26 universities. A missing observation receives 50. Name recognition can affect favorability. Published rankings also use outcomes, so the factors can overlap.

The education score gives 30% each to the learning opportunities survey and six-year completion. First-year retention and faculty access each count for 20%. The survey has 265 matches. The remaining 73 receive its median, 67. Completion covers the 2019–20 entering cohort, retention covers fall 2023 entrants and faculty ratios come from fall 2024. Faculty access uses 500 divided by students per faculty member, capped at 100.

These indicators reflect student preparation and resources as well as educational experiences. They do not isolate institutional effects. The analysis leaves out price, aid, program quality, disability support and the likelihood of admission.

### What AI judgment changes

AI assisted the editorial review and writing. The published adjustments encode the editor’s preferences about particular schools. They are subjective, and some deliberately give extra influence to evidence that already enters the model. They do not demonstrate that the underlying observations are wrong.

All schools start at 40 on the 100-point editorial scale, worth four of ten points. The published review leaves 325 unchanged. The other 13 have a reason in the score file.

| Decision | Effect at the published weights |
|---|---|
| Harvard and Stanford | Add 1.25 points each to reflect an editorial preference for their appeal within the leading group. |
| Chicago and Pennsylvania | Subtract one point from Chicago and add 0.75 to Pennsylvania based on selected peer comparisons and academic indicators. |
| Amherst and Williams | Assign Amherst 4.50 points and give Williams enough to match its total. |
| Berkeley and Los Angeles | Assign Berkeley 6.50 points and give Los Angeles enough to match its total. |
| Sparse evidence | Add one point to Swarthmore, Davidson, Middlebury, Bates and Colby. Each has fewer than two pairs, a gap of at least 75 preference positions, median standing of 25 or better and at least 85% completion. |

The pair adjustments intentionally create two ties in the reference edition. The calculator stores fixed scores, so a different mix may break the ties. Use `--weights 50 20 20 0` to remove the editorial factor without changing the proportions of the other three.

## Sources

The snapshot reflects the analysis dated December 19, 2026. Source pages can change. These links identify the research inputs and do not grant permission to copy their files.

1. [The Olive Book, About the Ranking](https://www.olive-book.com/wp-content/uploads/2024/11/About-the-Ranking.pdf). November 2024. The model uses the preference table before the acceptance-rate adjustment.
2. Christopher Avery, Mark Glickman, Caroline Hoxby and Andrew Metrick. [A Revealed Preference Ranking of U.S. Colleges and Universities](https://kylewoodward.com/blog-data/pdfs/references/avery%2Bglickman%2Bhoxby%2Bmetrick-the-quarterly-journal-of-economics-2013A.pdf). *Quarterly Journal of Economics*, 2013, table III. The study follows 3,240 high-achieving students around 2000.
3. [Archived Parchment comparisons](https://github.com/mattgg2015/university-ranking/tree/3b3fd1d5dd0094b3ef8bd253bbc7d6afc0e42806). The analysis used 757 pairs among 40 universities. The archive does not supply individual decision dates.
4. [Parchment, Williams and Amherst](https://www.parchment.com/c/college/tools/college-cross-admit-comparison.php?compare=Williams+College&with=Amherst+College). The only additional pair covers two liberal arts colleges.
5. Andrew G. Reiter, [U.S. News & World Report Historical Liberal Arts College and University Rankings](https://www.andyreiter.com/datasets/). The calculation uses ten editions from the two category archives.
6. [YouGov Ratings, universities in America](https://yougov.com/en-us/ratings/universities). Source: YouGov plc, 2026, © All rights reserved. The prestige measure incorporates public favorability for the third quarter of 2026. See the [public data terms](https://yougov.com/en-us/about/terms/public-data-license).
7. [The Wall Street Journal and College Pulse, 2025 Best Colleges](https://prod-i.a.dj.com/public/resources/documents/WSJ.College.Sept2024.pdf). September 2024 publication. The learning measure uses the learning opportunities column.
8. [U.S. Department of Education, College Scorecard](https://collegescorecard.ed.gov/data/). November 2, 2026 institutional snapshot. See the [data dictionary](https://collegescorecard.ed.gov/files/CollegeScorecardDataDictionary.xlsx) and [definitions](https://collegescorecard.ed.gov/files/InstitutionDataDocumentation.pdf). The education inputs use C150_4, RET_FT4 and STUFACR. Carnegie Basic Classification codes 15 and 16 label research universities. Code 21 labels liberal arts colleges.

See [use and rights](NOTICES.md) for attribution and limitations. The guide is for personal research only. Verify every decision with the institutions.
