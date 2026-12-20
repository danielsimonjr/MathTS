---
'@danielsimonjr/mathts-functions': patch
'@danielsimonjr/mathts-statistics': patch
---

Fix statistics parity bugs (#1593): the exact tie-free Kendall p-value no longer subtracts already-updated recurrence cells; `kolmogorovSmirnovTest` returns the exact two-sided Kolmogorov p-value; `multipleTest`/`multipleComparison` support `'by'` and throw a TypeError for unknown methods; `glm` supports `'binomial'` (logit) and `'normal'` (identity) families and throws a TypeError for unknown families or links; `cov` throws a TypeError for a `ddof` that is not a non-negative integer.
