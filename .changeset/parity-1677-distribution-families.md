---
'@danielsimonjr/mathts-statistics': minor
'@danielsimonjr/mathts-functions': minor
---

Add distribution families (generalized extreme value, generalized Pareto, Birnbaum-Saunders, Burr, inverse gamma, Erlang, Gompertz-Makeham, half-normal, Cauchy, Bernoulli, geometric, beta-binomial, hypoexponential, Dirichlet, empirical, kernel, failure and graph-property distributions), functions by distribution name (`cdf`, `pdf`, `icdf`, `randomFromDist`, `fitdist`), MATLAB random functions with sizes and array parameters (`normrnd`, `gamrnd`, ...), and the MATLAB procedures `ttest`, `ttest2`, `ansaribradley`, `barttest`, `chi2gof`, `jbtest`, `dwtest`, `bootstrp`, `datasample`, `gmdistribution`, `cluster`, `haltonset`, `johnsrnd`, `iwishrnd` and `hmcSampler` (#1677). `geometricPMF(0, p)` is now 0 instead of `NaN`.
