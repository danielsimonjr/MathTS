---
'@danielsimonjr/mathts-functions': patch
---

Fix distribution quantile tails and the chi-square sampler (#1592): chi-square, gamma, beta, F and Student t quantiles now invert the CDF with a bracketed solver that expands its bracket and stops at full double precision, so tail quantiles are accurate instead of diverging or clamping; chi-square quantiles use the Gamma(k/2, scale 2) identity. `chiSquaredDist(k).sample()` and `sampleN` draw Gamma(k/2, scale 2) samples, which is correct for non-integer k; seeded chi-square `sampleN` streams therefore change.
