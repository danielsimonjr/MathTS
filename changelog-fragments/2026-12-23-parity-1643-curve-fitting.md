### Added

- **Curve fitting and regression family (#1643):** fit objects (`fittype`, `cfit`, `sfit`, `fitCurve`, `fitSurface`, `confint`, `predint`), nonlinear regression (`nlinfit`, `nlparci`, `nlpredci`, `fitnlm`, `profileLikelihood`), nonlinear mixed effects (`nlmefit`, `nlmefitsa`), the Mathcad fit functions, multivariate polynomial regression (`polycoeff`, `polyfitc`, `polyfitstat`), rational regression, the Wolfram `Fit`, NIPALS principal components, and outlier and missing-value helpers.
- **Options of existing fits (#1643):** `expfit` with `{ offset: true }`, `logfit` with `{ shift: true }`, `polyfit` with several variables or a list of terms, and `loess` with `{ span, degree }`, which returns a model.
