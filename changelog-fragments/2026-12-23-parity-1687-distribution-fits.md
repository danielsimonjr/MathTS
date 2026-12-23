### Added

- **Fit functions (#1687):** `normfit`, `lognfit`, `exponentialFit` (MATLAB `expfit`; `expfit` stays the exponential curve fit), `gamfit`, `betafit`, `binofit`, `evfit`, `gevfit`, `gpfit`, `nbinfit`, `poissfit`, `raylfit`, `unifit` and `wblfit` return the maximum likelihood estimates and their confidence limits, with censoring and frequencies where MATLAB has them.
- **Likelihood functions (#1687):** `normlike`, `lognlike`, `explike`, `gamlike`, `betalike`, `evlike`, `gevlike`, `gplike` and `wbllike` return the negative log-likelihood and the inverse of the observed information, from exact derivatives.
- **Confidence limits (#1687):** `paramci` and the `paramci` method of a `fitdist` result have the options `type` (`'exact'`, `'wald'` or `'lr'` for the likelihood ratio), `parameter` and `logFlag`. `bootci` has the bootstrap intervals `bca`, `norm`, `per`, `cper` and `stud`.
- **`copulafit` (#1687):** maximum likelihood fits of the Gaussian, t, Clayton, Frank and Gumbel copulas.
- **`fitDistribution` (#1687):** the families `gev`, `gpd` and `extremeValue`, also for right-censored data, and the `rate` of a gamma fit next to its `scale`.

### Changed

- **`fitdist` (#1687):** the search and the covariance use exact derivatives instead of finite differences for eleven families.

### Fixed

- **`fitdist` without a maximum (#1687):** data whose likelihood grows without limit, such as equal observations in a Weibull fit, gave the point where the search stopped; they now give a `RangeError`.
- **`fitdist` for a GEV law with a bounded support (#1687):** some samples failed because the start value made an observation impossible.
- **`proflik` (#1687):** a value of the parameter that made an observation impossible at the estimates of the others had the log-likelihood `-Infinity`; the search now moves the others first.
