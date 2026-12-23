---
'@danielsimonjr/mathts-statistics': minor
'@danielsimonjr/mathts-trigonometry': minor
'@danielsimonjr/mathts-functions': minor
---

Add the conventions of MATLAB, Mathcad, Mathematica, NumPy and SciPy as options and separate names (#1712). No default changes. New names: `atan2xy(x, y)`, `gammaincc`, `factorInteger` (`[prime, exponent]` pairs), `DivisorSigma(k, n)` and the Mathcad functions `dhypergeom`, `phypergeom`, `qhypergeom` and `rhypergeom` in the order `(m, a, b, n)`. New options: `sinc(x, { normalized: false })`, the Hyndman-Fan types 1 to 9 as `method` of `quantile`, `prctile`, `Quartiles` and `InterquartileRange`, and `fitDistribution(name, data, { unbiased, parameterization })`.
