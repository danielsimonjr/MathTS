### Added

- **Continuous laws (#1680):** `hyperbolicSecantDist`, `inverseChiSquaredDist`, `uniformSumDist` (Irwin-Hall), `jonesFaddySkewTDist`, `johnsonDist`, `kappa3Dist`, `kappa4Dist`, `kDist`, `kumaraswamyDist`, `landauDist`, `asymmetricLaplaceDist`, `levyDist`, `leftSkewedLevyDist`, `lindleyDist`, `logOfGammaDist`, `logGammaDist`, `logLaplaceDist`, `lomaxDist`, `marchenkoPasturDist`, `maxwellDist`, `meixnerDist`, `mielkeDist`, `minStableDist`, `moyalDist`, `noncentralBetaDist`, `normalInverseGaussianDist`, `pearson3Dist`, `pearsonCoefficientDist`, `pertDist` and `powerFunctionDist`.
- **Kolmogorov-Smirnov laws (#1680):** `ksOneSidedDist`, `ksTwoSidedDist` and `kolmogorovDist` with densities, quantiles and moments.
- **Discrete laws (#1680):** `logSeriesDist`, `walleniusHypergeometricDist`, `negativeHypergeometricDist`, `pascalDist`, `planckDist`, `poissonBinomialDist`, `poissonConsulDist`, `polyaAeppliDist` and `pointCountDist` for point processes.
- **Multivariate and matrix laws (#1680):** `inverseWishartDist`, `matrixNormalDist`, `matrixTDist`, `logMultinormalDist`, `multivariateHypergeometricDist`, `multivariatePoissonDist`, `negativeMultinomialDist`, `normalInverseGammaDist`, `orthogonalGroupDist` and `matrixPropertyDist`.
- **Derived and learned laws (#1680):** `orderDist`, `parameterMixtureDist`, `marginalDist` and `learnDistribution`, with a normal law, a Gaussian mixture, kernels, a density tree or a table, selected by cross-validation.
- **MATLAB and Mathcad functions (#1680):** `knntest`, `mmdtest`, `pearsinv` and `pgeom`.
- **Distribution names (#1680):** `cdf`, `pdf`, `icdf`, `randomFromDist` and `distributionByName` take 57 more names, with the SciPy names as aliases.

### Fixed

- **Poisson samples (#1680):** `poissonDist(lambda)` drew numbers near 745 for every `lambda` above 745, because `exp(-lambda)` underflowed.
- **Gamma and Weibull laws at infinity (#1680):** `gammaDist` and `weibullDist` gave `NaN` for the density at `Infinity`, and `gammaDist` also for its tails.
- **Log tails of the gamma law (#1680):** `logcdf` and `logsf` of `gammaDist` and the laws on it had an error of 4e-7 for a shape of 1500, because their series stopped too soon.
- **Discrete quantiles (#1680):** the quantile search of a law with an infinite mean, or without a lower end of its support, did not end.
- **`negativeBinomialDist` (#1680):** `r` can be any real number above 0.
- `mixtureDist(...).sampleWith(rng, n)` draws from a component instead of a root search on the mixture
  quantile (about 100 times faster), and `geometricPMF` keeps its digits for a tiny `p`.
