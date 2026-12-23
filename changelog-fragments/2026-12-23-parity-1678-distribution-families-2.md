### Added

- **Distribution families, part 2 (#1678):** `laplaceDist`, `logisticDist`, `logLogisticDist`, `logUniformDist`, `nakagamiDist`, `riceDist`, `skewNormalDist`, `vonMisesDist`, `stableDist`, `truncatedNormalDist`, `tLocationScaleDist`, `noncentralChiSquaredDist`, `noncentralFDist`, `noncentralTDist`, `pearsonDist`, `piecewiseLinearDist`, `multinomialDist` and `multivariateTDist`, with log tails that stay accurate where the probability underflows. `paretotails` fits generalized Pareto tails, `reliabilityDist` gives the lifetime of a system, and `sliceDist` and `stationaryDist` give the laws of a stochastic process.
- **MATLAB distribution functions (#1678):** `lognrnd`, `nbinrnd`, `poissrnd`, `raylrnd`, `trnd`, `unidrnd`, `wblrnd`, the inverse, density, random and moment functions of the noncentral F, t and chi-square laws, `pearspdf`, `pearscdf`, `pearsrnd`, `mvncdf`, `mvtcdf`, `mvtpdf`, `mvtrnd`, `mnpdf` and `mnrnd`.
- **Likelihood and kernel estimates (#1678):** `makedist`, `mle` for named families and for user densities with censoring and truncation, `mlecov`, `negloglik`, `proflik`, `ksdensity` and `mvksdensity`. `fitdist` also fits Logistic, Loglogistic, Nakagami, NegativeBinomial, Rician, Stable and tLocationScale.
- **Tests, comparisons and sampling (#1678):** `kstest`, `lillietest`, `ztest`, `vartest`, `ranksum`, `multcompare`, `meanEffectSize`, `sampsizepwr`, `mhsample`, `slicesample`, `posterior`, `randsample`, `sobolset` and `qrandstream`.

### Changed

- **`negativeBinomialDist` takes any positive real `r` (#1678):** it needed a positive integer.

### Fixed

- **`mixtureDist` of discrete laws inverts its distribution function exactly (#1678)**, and `truncatedDist` keeps its accuracy when the interval is in the upper tail.
- **Noncentral distribution functions (#1678):** `noncentralTCDF` had an error of about 1e-4 and could leave `[0, 1]` (`noncentralTCDF(0.5, 0.7, 0.3)` was 976); `noncentralChi2CDF`, `noncentralFCDF` and `noncentralChi2PDF` returned 0 or a truncated sum for a large noncentrality. They now agree with mpmath to 1e-12 in both tails. `tTestPower` uses the same kernel; its error was 5e-5 for a small sample.
- **Overflow in densities (#1678):** `vonMisesPDF` was NaN from a concentration of about 710, `skellamPMF` for large means, `logisticPDF` and `gevPDF` far on the left; `nakagamiPDF` and `inverseGammaPDF` lost digits for a large shape.
- **Tails that cancelled (#1678):** `skewNormalCDF`, `inverseGammaCDF`, `cauchyCDF`, `cauchyQuantile`, `logisticQuantile`, `exponentialCDF`, `gevCDF` with a small shape, and the truncated normal functions on a narrow interval keep full relative precision. `cauchyQuantile(0)` and `cauchyQuantile(1)` are infinite, and a scale that is not positive gives NaN in the Cauchy, Laplace, logistic, GEV, Rice, inverse gamma, skew normal and truncated normal functions.
- **Densities with large parameters (#1678):** the gamma, chi-squared, beta, F, Student t, Poisson and binomial densities use a saddle-point form, for the scalar functions and the distribution objects. `studentTPDF(2, 1e10)` had an error of 7e-7, `poissonPMF` 2e-10 for a count just above 20, and all of them about 1e-9 for parameters of 1e6.
