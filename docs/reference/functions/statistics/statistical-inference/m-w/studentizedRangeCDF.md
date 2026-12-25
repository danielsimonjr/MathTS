# studentizedRangeCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/hypothesis-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/hypothesis-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
studentizedRangeCDF(q: number, k: number, df: number): number
```

**See Also:** [`fTest`](../a-l/fTest.md) · [`fisherExact`](../a-l/fisherExact.md) · [`jarqueBera`](../a-l/jarqueBera.md) · [`kruskalWallis`](../a-l/kruskalWallis.md) · [`signedRankTest`](signedRankTest.md) · [`studentizedRangeQuantile`](studentizedRangeQuantile.md) · [`tukeyHSD`](tukeyHSD.md) · [`wilcoxon`](wilcoxon.md)
<!-- END GENERATED -->

Distribution function of the studentized range statistic.

## Details

- `studentizedRangeCDF(q, k, df)` returns `P(R <= q)` for the range of `k >= 2` independent sample means over a common standard-error estimate with `df > 0` degrees of freedom.
- Values are computed by nested Simpson quadrature: an outer integral over the chi-scaled denominator density and an inner range probability; `k = Infinity` measures the range of infinitely many normals (`0` at every finite `q`), and `k = 2` reduces to the `F(1, df)` distribution of the squared difference (the code takes the exact `sqrt(2) * |Student t|` identity).

## Examples

### Basic Examples

```ts
studentizedRangeCDF(3, 3, 10); // => 0.86501658481
```

## See Also

[`studentizedRangeQuantile`](studentizedRangeQuantile.md) inverts this function, and [`tukeyHSD`](tukeyHSD.md) consumes both.
