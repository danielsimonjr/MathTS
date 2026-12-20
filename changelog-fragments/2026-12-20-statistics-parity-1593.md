### Fixed

- **Statistics parity bugs (#1593):** the exact tie-free Kendall p-value no longer subtracts already-updated recurrence cells; `kolmogorovSmirnovTest` returns the exact two-sided Kolmogorov p-value; `multipleTest`/`multipleComparison` support the `'by'` (Benjamini-Yekutieli) correction and throw a `TypeError` for unknown methods; `glm` supports the `'binomial'` (logit) and `'normal'` (identity) families and throws a `TypeError` for unknown families or links; and `cov` throws a `TypeError` for a `ddof` that is not a non-negative integer.
