### Added

- **Distribution families (#1677):** `gevDist`, `gevQuantile`, `extremeValueDist` (minimum type), `generalizedParetoDist`, `birnbaumSaundersDist`, `burrDist`, `inverseGammaDist`, `erlangDist`, `gompertzMakehamDist`, `halfNormalDist`, `cauchyDist`, `bernoulliDist`, `geometricDist`, `betaBinomialDist`, `hypoexponentialDist`, `dirichletDist`, `empiricalDist`, `kernelMixtureDist`, `kernelDist`, `failureDist` and `graphPropertyDist`. `multivariateNormal` has `cdf`, `logcdf` and `marginal`; `fitMultivariateNormal` fits it.
- **Functions by distribution name (#1677):** `cdf`, `pdf` and `icdf` take `(name, x, ...params)`, `randomFromDist` draws, and `fitdist` fits 19 families with `paramci`, `negloglik`, `truncate` and censoring.
- **MATLAB random and distribution functions (#1677):** `normrnd`, `unifrnd`, `betarnd`, `binornd`, `chi2rnd`, `evrnd`, `exprnd`, `frnd`, `gamrnd`, `geornd`, `gevrnd`, `gprnd`, `hygernd` with sizes, array parameters and seeds; `chi2inv` and the `geo*`, `gev*` and `gp*` functions.
- **MATLAB procedures (#1677):** `ttest`, `ttest2`, `ansaribradley`, `barttest`, `chi2gof`, `jbtest`, `dwtest`, `bootstrp`, `datasample`, `gmdistribution`, `cluster`, `haltonset`, `johnsrnd`, `iwishrnd`, `hmcSampler` and `HamiltonianSampler`. `ecdf` takes censoring, frequencies and confidence bounds.

### Fixed

- **`geometricPMF(0, p)` is 0 (#1677):** it returned `NaN` for an integer below the support. The option `{ failures: true }` counts failures from 0.
