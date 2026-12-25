# fTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/hypothesis-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/hypothesis-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
fTest(x: Vec | VectorMatrix, y: Vec | VectorMatrix): FTestResult
```

**See Also:** [`fisherExact`](fisherExact.md) · [`jarqueBera`](jarqueBera.md) · [`kruskalWallis`](kruskalWallis.md) · [`signedRankTest`](../r-w/signedRankTest.md) · [`studentizedRangeCDF`](../r-w/studentizedRangeCDF.md) · [`studentizedRangeQuantile`](../r-w/studentizedRangeQuantile.md) · [`tukeyHSD`](../r-w/tukeyHSD.md) · [`wilcoxon`](../r-w/wilcoxon.md)
<!-- END GENERATED -->

Two-sample F-test for equality of variances.

## Details

- `fTest(x, y)` computes `F = s1^2 / s2^2` on the two unbiased sample variances and the two-sided p-value `2 * min(F_cdf, 1 - F_cdf)` under `F(df1, df2)`.
- Each sample needs at least two observations (`df1 = n1 - 1`, `df2 = n2 - 1` in the result), and a zero-variance denominator sample throws.
- Each variance is computed with its own power-of-2 scale, so an extreme scale mismatch between the samples cannot underflow the smaller one.

## Examples

### Basic Examples

```ts
const r = fTest([2, 3, 4, 5], [1, 2, 3, 10]);
[r.statistic, r.df1, r.df2]; // => [0.1, 3, 3]
r.pValue; // => 0.09048484886749097
```

## See Also

[`tTest` and `bartlett` records of the descriptive-measures pages](../../descriptive-measures/index.md) cover the one-sample and multi-sample variance tests; this page pairs with [`jarqueBera`](jarqueBera.md) for normality.
