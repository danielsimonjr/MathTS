# @danielsimonjr/mathts-statistics

**Statistics & probability** for [MathTS](https://github.com/danielsimonjr/mathts) — a focused,
standalone library covering descriptive statistics, probability distributions, hypothesis tests,
and combinatorics.

The statistics package owns the reduction factories, descriptive measures, and selection algorithms.
Import native kernels such as `weightedMean` and `quantileOfSorted` from the same package root.
The functions package binds sampling factories to the caller’s typed scope and configuration.
Statistics owns distribution objects, inference, regression, resampling and probability.
These APIs use numeric primitives from `@danielsimonjr/mathts-core/special`.
The functions package re-exports the same bindings and connects its optional WASM dispatchers.
Standalone calls use the same JavaScript fallback kernels.

The internal MathJS mode uses ordered reductions and the caller's dispatch rules.
Native calls retain their existing precision and normalization rules.

## Install

```sh
npm install @danielsimonjr/mathts-statistics
```

## Conventions (NumPy / pandas)

- **`variance` / `std` / `cov` and `ddof`:** `{ ddof: k }` divides by `n - k` (NumPy). `k` is any non-negative integer: `0` is population, `1` is sample (the default), `2` divides by `n - 2`. When `k >= n` the result is `NaN`. The mathjs strings `'uncorrected' | 'unbiased' | 'biased'` remain accepted. Passing a string and `{ ddof }` that name different divisors throws `TypeError`. The string `'unbiased'` on a single finite value stays mathjs's `0`; `{ ddof: 1 }` on that input is `NaN`.
- **Missing data:** `mean` / `median` / `variance` / `std` / `describe` / `quantileSeq` / `iqr` / `ptp` propagate `NaN` by default. For `describe`, a `NaN` gives `nobs = x.length` and `NaN` in every other field; with `skipNaN` or `skipna`, `nobs` counts the values that remain (0 if none, with `NaN` in the other fields). `{ skipNaN: true }` or `{ skipna: true }` omits `NaN` and keeps `±Infinity` (`numpy.nanmean`). `quantileSeq(x, p, { skipNaN: true })`, `iqr(x, { skipNaN: true })`, `ptp(x, { skipNaN: true })` and `histogram(x, bins, { skipNaN: true })` take the same option. `histogram` throws on NaN unless the option is set, and always throws on `±Infinity`. The same option works with a dimension: `mean(A, dim, { skipna: true })`. Helpers: `nanmean`, `nanmedian`, `nanvariance`, `nanstd` (default sample `ddof=1`). For the helpers, an all-NaN input is `NaN`.
- **Empty input:** `mean`, `median`, `mode`, `variance`, and `std` return `NaN` (no throw). `describe` throws on empty input. `mode` of a non-empty sample is still an array of modes.
- **`kendalltau` p-value:** default matches SciPy `method='auto'` — exact enumeration when n ≤ 33 and there are no ties, otherwise the normal approximation. `describe` adds sample `std` (ddof = 1) and `q25` / `q50` / `q75` (NumPy `linear`). `quantileSeq` accepts `{ method, sorted }` and the NumPy method names (`weibull`, `hazen`, `averaged_inverted_cdf`, …) plus `inclusive` (linear) and `exclusive` (weibull). One-sample `kolmogorovSmirnovTest` accepts `'norm'` and `'normal'` as N(0, 1). Two-sample `kolmogorovSmirnov2Test` defaults to SciPy `auto` (exact when n₁·n₂ ≤ 10000).

## What's included

- **Descriptive statistics** — `mean`, `median`, `mode`, `variance`, `std`, `nanmean`, `nanmedian`,
  `nanvariance`, `nanstd`, `quantileSeq`, `mad` (median absolute deviation), `iqr`, `sem`, `zscore`, `moment`,
  `skewness`, `kurtosis`, `gmean`,
  `hmean`, `cov`, `corr`, `corrcoef`, `rankdata`, `ptp`, `trimmedMean`, `variation`, `describe`,
  `logsumexp`, `softmax`, `detrend`, `movingAverage`, `ewma`, `acf`, and the correlation helpers
  `pearsonr`, `spearman`, `spearmanr`, `kendalltau` / `kendallTau`.
- **Matrix layout (`cov`, `corrcoef`)** — the default layout is _observations as rows, variables as
  columns_ (`rowvar: false`). NumPy's `np.cov` / `np.corrcoef` default is the transpose: pass
  `{ rowvar: true }` to get variables as rows. `corrcoef([[1, 2, 3], [4, 5, 6]], { rowvar: true })`
  returns the 2×2 matrix `[[1, 1], [1, 1]]`, the same as `np.corrcoef([[1, 2, 3], [4, 5, 6]])`.
  `rowvar` applies to the matrix form only: `cov(x, y)` with two vectors throws when `rowvar` is `true`.
  Rows of unequal length throw a `RangeError` in both layouts.
- **Parallel reductions** — `parallelStat*` helpers mirror the typed reductions on `Float64Array`;
  most op thresholds in `ComputePool` are `'never'` today (inline JS), but the API stays
  `async`-friendly where the typed layer returns a `Promise`. Factory `mad` is **median**
  absolute deviation; `parallelStatMAD` / `parallelStatMeanAD` are **mean** absolute deviation
  from the mean (not the same statistic). `quickSelect` / `medianSelect` / `minSelect` /
  `maxSelect` are synchronous selection utilities.
- **Regression & resampling** — `linearRegression`, `polyFit`, `linregress`, `pearsonr`,
  `spearman`, `spearmanr`, `kendalltau`, `meanCI`, `proportionCI`, `bootstrapCI`,
  `permutationTest`, `mahalanobis`, `hotellingT2`, `kmeans`, `spectralClustering`.
- **Probability distributions** — distribution objects with `.pdf`, `.cdf`, `.quantile`, `.mean`,
  `.variance`, `.sample()` (one draw), `.sample(n)` (a `Float64Array` of `n` unseeded draws; `n` is at most 2**26, above that it throws `RangeError`), and
  `.sampleN(n, { seed })` (async batch, optionally seeded; use it when the draws must reproduce)
  (`normalDist`, `gammaDist`, `betaDist`, `binomialDist`, `poissonDist`, `exponentialDist`,
  `chiSquaredDist`, `fDist`, `tDist`, `logNormalDist`, `uniformDist`, `weibullDist`,
  `hypergeometricDist`, `negativeBinomialDist`, `paretoDist`, `rayleighDist`, `triangularDist`,
  `discreteUniformDist`, `gumbelDist`, `invGaussDist`, `multivariateNormal`), plus free CDF/quantile
  functions, `studentizedRangeCDF` / `studentizedRangeQuantile`, and `entropy` / `jsDivergence`.
  **`gammaDist` parameterization:** the positional second argument is **rate** (`scale = 1/rate`).
  SciPy `stats.gamma(a=2, scale=2)` maps to `gammaDist(2, { scale: 2 })` or `gammaDist({ shape: 2, scale: 2 })`;
  `gammaDist(2, 2)` is rate `2` (SciPy `scale=0.5`, pdf(1) ≈ 0.541). Passing `rate` and `scale`
  together throws. Shape, rate, and scale must be finite and strictly positive.
  **`exponentialDist` parameterization:** the argument is the **rate** (`mean = 1/rate`), so
  SciPy `stats.expon(scale=2)` is `exponentialDist(0.5)`. A constructor throws a `TypeError` for an
  argument that it would ignore, such as `gammaDist(2, 2, { scale: 2 })` or an unknown option key.
  `docs/advanced.md` has the table of every constructor and its SciPy equivalent.
- **Hypothesis tests** — `studentTTest` (one-sample vs `popmean` or two-sample Welch), `studentTTestPaired`, `anova`, `anova2`,
  `chiSquareTest`, `kolmogorovSmirnovTest` + `kolmogorovSmirnov2Test`, `mannWhitneyTest`,
  `shapiroWilkTest`, `leveneTest`, `bartlettTest`, `proportionZTest`, `binomialTest`, `fTest`,
  `jarqueBera`, `kruskalWallis`, `wilcoxon`, `fisherExact`, `tukeyHSD`, `andersonDarlingTest`,
  `dagostinoTest`, `friedmanTest`, `multipleComparison`, `principalComponentAnalysis`.
  `chiSquareTest`, `kolmogorovSmirnovTest`, `mannWhitneyTest` and `shapiroWilkTest` return a
  Promise, so call them with `await`. The other tests in this list return their result directly.
  `wilcoxon` uses the exact signed-rank distribution through 50 differences when there are
  no zeros or ties. With zeros or ties it enumerates sign assignments through 13 differences.
  The remaining cases use the normal approximation.
- **Probability & combinatorics** — `combinations`, `combinationsWithRep`, `permutations`,
  `multinomial`, `factorial`, `doubleFactorial`, `risingFactorial`, `fallingFactorial`,
  `subfactorial`, `bernoulli`, `gamma`, `lgamma`, `kldivergence`, and seedable RNG (`random`,
  `randomInt`, `pickRandom`, `seedProbabilityRng`).

## Example

```ts node
import {
  anova,
  kendallTau,
  hypergeometricDist,
  kolmogorovSmirnov2Test,
  normalDist,
  shapiroWilkTest,
} from '@danielsimonjr/mathts-statistics';

anova([
  [8.1, 8.3, 7.9],
  [9.1, 9.5, 8.9],
]); // one-way ANOVA F + p
kendallTau([1, 2, 3, 4, 5], [2, 1, 4, 3, 5]); // 0.6
hypergeometricDist(50, 5, 10).pdf(1); // 0.4313371972
kolmogorovSmirnov2Test([1, 2, 3], [2, 3, 4]); // { statistic, pValue }
const normality = await shapiroWilkTest([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); // { statistic, pValue }

const d = normalDist(0, 1);
d.sample(); // one U(…) draw mapped to N(0,1)
const batch = await d.sampleN(5, { seed: 1 }); // Float64Array length 5, reproducible
const five = d.sample(5); // Float64Array length 5, unseeded
console.log(batch.length, five.length);
```

## License

MIT
