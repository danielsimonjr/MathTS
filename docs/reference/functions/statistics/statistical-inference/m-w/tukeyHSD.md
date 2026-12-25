# tukeyHSD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/hypothesis-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/hypothesis-tests.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
tukeyHSD(input: NativeMatrixInput<Vec[]>, alpha?: number): TukeyComparison[]
```

**See Also:** [`fTest`](../a-l/fTest.md) · [`fisherExact`](../a-l/fisherExact.md) · [`jarqueBera`](../a-l/jarqueBera.md) · [`kruskalWallis`](../a-l/kruskalWallis.md) · [`signedRankTest`](signedRankTest.md) · [`studentizedRangeCDF`](studentizedRangeCDF.md) · [`studentizedRangeQuantile`](studentizedRangeQuantile.md) · [`wilcoxon`](wilcoxon.md)
<!-- END GENERATED -->

Tukey's honestly-significant-difference post-hoc comparisons.

## Details

- `tukeyHSD(groups, alpha?)` takes the groups as rows (one sample per row) and returns one `{ groups, meanDifference, qStatistic, pValue, reject }` entry per pair: the pooled mean-square error, the Tukey-Kramer standard error for unbalanced groups, the studentized-range p-value at `alpha` (default `0.05`) and the `reject` flag when `q` exceeds the critical value `1 - alpha`.
- At least two groups are required, and each group must hold more observations than there are groups (residual df `> 0`).

## Examples

### Basic Examples

```ts
const t = tukeyHSD([
  [2, 3, 4],
  [5, 6, 7],
]);
[t[0].groups, t[0].reject]; // => [[0, 1], true]
t[0].qStatistic; // => 5.196152422706632
```

## See Also

[`studentizedRangeCDF`](studentizedRangeCDF.md) and [`studentizedRangeQuantile`](studentizedRangeQuantile.md) are the tail machinery it consumes.
