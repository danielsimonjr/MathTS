# jarqueBera

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/hypothesis-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/hypothesis-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
jarqueBera(x: Vec | VectorMatrix): JarqueBeraResult
```

**See Also:** [`fTest`](fTest.md) · [`fisherExact`](fisherExact.md) · [`kruskalWallis`](kruskalWallis.md) · [`signedRankTest`](../m-w/signedRankTest.md) · [`studentizedRangeCDF`](../m-w/studentizedRangeCDF.md) · [`studentizedRangeQuantile`](../m-w/studentizedRangeQuantile.md) · [`tukeyHSD`](../m-w/tukeyHSD.md) · [`wilcoxon`](../m-w/wilcoxon.md)
<!-- END GENERATED -->

Jarque-Bera test of normality from sample skewness and kurtosis.

## Details

- `jarqueBera(x)` computes `JB = n / 6 * (S^2 + K^2 / 4)` from the (biased) sample skewness `S` and excess kurtosis `K`; `JB` is asymptotically chi-squared with `2` degrees of freedom.
- The result is `{ statistic, pValue, skewness, kurtosis }`; the sample needs at least two observations, and a constant sample throws (the skewness is undefined there).
- `x` may be a flat vector or a matrix (each row is one sample input; the function reads a single numeric sample).

## Examples

### Basic Examples

```ts
const r = jarqueBera([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.skewness * 1e12) / 1e12];
// => [0.624487297215, 0]
r.pValue; // => 0.731803203673548
```

## See Also

[`wilcoxon`](../m-w/wilcoxon.md) and [`kruskalWallis`](kruskalWallis.md) are the rank-based relatives of this sample.
