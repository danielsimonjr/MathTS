---
'@danielsimonjr/mathts-statistics': minor
'@danielsimonjr/mathts-functions': minor
---

Add the probability distributions of SciPy and the Wolfram Language from `hypsecant` to `PowerDistribution`: univariate laws (`landauDist`, `kappa4Dist`, `noncentralBetaDist`, `kolmogorovDist`, ...), multivariate and matrix laws (`inverseWishartDist`, `matrixTDist`, `multivariateHypergeometricDist`, ...), the derived laws `orderDist`, `parameterMixtureDist` and `marginalDist`, `learnDistribution`, the MATLAB tests `knntest` and `mmdtest`, and `pearsinv` and `pgeom` (#1680). `cdf`, `pdf`, `icdf` and `distributionByName` take 57 new names. Corrections: `poissonDist` draws right samples for a mean above 745, `gammaDist` and `weibullDist` have a density of 0 at infinity, the log tails of `gammaDist` are right for a shape above 1000, and `negativeBinomialDist` takes any real `r > 0`.
