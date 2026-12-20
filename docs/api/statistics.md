# @danielsimonjr/mathts-statistics API Reference

Statistics and probability for MathTS: descriptive statistics, distributions, hypothesis tests and combinatorics.

statistics depends on arithmetic, core, geometry and matrix, and on functions as a peer. It owns the reduction factories, descriptive measures and selection algorithms, and it also exports distributions and inference from functions. It is not a thin re-export. Its ./internal entry carries the MathJS statistics mode; compat/src/statistics/statistics.ts is a thin binder to @danielsimonjr/mathts-statistics/internal.

- **Package:** `@danielsimonjr/mathts-statistics` 0.5.4
- **Directory:** `statistics/`
- **Dependencies:** `mathts-arithmetic`, `mathts-core`, `mathts-geometry`, `mathts-matrix`
- **Peer dependencies:** `mathts-functions`
- **Entry points:** `.`, `./package.json`, `./internal`, `./kernels`

## Installation

```bash
npm install @danielsimonjr/mathts-statistics
```

## Exports

187 exported names, read from the built entry of this package.

### function (183)

`acf`, `andersonDarlingTest`, `anova`, `anova2`, `bartlettTest`, `bernoulli`, `bernoulliPMF`, `beta`, `betaCDF`, `betaDist`, `betaPDF`, `betaQuantile`, `binomialDist`, `binomialPMF`, `binomialTest`, `bootstrapCI`, `cauchyCDF`, `cauchyPDF`, `cauchyQuantile`, `chiSquareTest`, `chiSquaredCDF`, `chiSquaredDist`, `chiSquaredQuantile`, `combinations`, `combinationsWithRep`, `corr`, `corrcoef`, `cov`, `cummax`, `cummin`, `cumprod`, `cumsum`, `cumtrapz`, `dagostinoTest`, `describe`, `detrend`, `digamma`, `discreteUniformDist`, `doubleFactorial`, `entropy`, `ewma`, `exponentialCDF`, `exponentialDist`, `exponentialPDF`, `fCDF`, `fDist`, `fQuantile`, `fTest`, `factorial`, `fallingFactorial`, `fisherExact`, `friedmanTest`, `gamma`, `gammaCDF`, `gammaDist`, `gammaPDF`, `gammaQuantile`, `geometricPMF`, `gmean`, `gumbelDist`, `histogram`, `hmean`, `hotellingT2`, `hypergeometricDist`, `invGaussDist`, `iqr`, `jarqueBera`, `jsDivergence`, `kendallTau`, `kendalltau`, `kldivergence`, `kmeans`, `kolmogorovSmirnov2Test`, `kolmogorovSmirnovTest`, `kruskalWallis`, `kurtosis`, `laplaceCDF`, `laplacePDF`, `laplaceQuantile`, `leveneTest`, `lgamma`, `linearRegression`, `linregress`, `logNormalDist`, `logisticCDF`, `logisticPDF`, `logisticQuantile`, `logsumexp`, `mad`, `mahalanobis`, `mannWhitneyTest`, `max`, `maxSelect`, `mean`, `meanCI`, `median`, `medianSelect`, `min`, `minSelect`, `mode`, `moment`, `movingAverage`, `multinomial`, `multipleComparison`, `multivariateNormal`, `nanmean`, `nanmedian`, `nanstd`, `nanvariance`, `negativeBinomialDist`, `noncentralChi2PDF`, `normalCDF`, `normalDist`, `normalPDF`, `normalQuantile`, `parallelStatCorr`, `parallelStatCumsum`, `parallelStatDistance`, `parallelStatHistogram`, `parallelStatMAD`, `parallelStatMax`, `parallelStatMean`, `parallelStatMeanAD`, `parallelStatMedian`, `parallelStatMin`, `parallelStatMinMax`, `parallelStatMode`, `parallelStatNorm`, `parallelStatPercentile`, `parallelStatProd`, `parallelStatQuantile`, `parallelStatStd`, `parallelStatSum`, `parallelStatVariance`, `paretoDist`, `pearsonr`, `permutationTest`, `permutations`, `pickRandom`, `poissonDist`, `poissonPMF`, `polyFit`, `principalComponentAnalysis`, `prod`, `proportionCI`, `proportionZTest`, `ptp`, `quantileSeq`, `quickSelect`, `random`, `randomInt`, `rankdata`, `rayleighDist`, `risingFactorial`, `seedProbabilityRng`, `sem`, `shapiroWilkTest`, `skewness`, `softmax`, `spearman`, `spearmanr`, `spectralClustering`, `std`, `studentTCDF`, `studentTPDF`, `studentTQuantile`, `studentTTest`, `studentTTestPaired`, `studentizedRangeCDF`, `studentizedRangeQuantile`, `subfactorial`, `sum`, `tDist`, `trapzF64`, `triangularDist`, `trimmedMean`, `tukeyHSD`, `uniformDist`, `variance`, `variation`, `weibullDist`, `wilcoxon`, `zscore`

### number (1)

`DIST_WORKER_THRESHOLD`

### object (3)

`typedDistributions`, `typedProbability`, `typedStatistics`

## Exports of `./internal`

4 exported names, read from the built entry of this package.

### function (4)

`bindCompatQuantile`, `bindCompatStatistics`, `createCompatMedian`, `createPartitionSelectKernel`

## See also

- [statistics/README.md](../../statistics/README.md) — package README
- [statistics-kernels.md](./statistics-kernels.md) — the `./kernels` subpath (native statistics kernels)
- [API index](./README.md)
