# contingencyMargins

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/contingency-tables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/contingency-tables.ts)

**Surfaces:** functions export

**Usage**

```ts
contingencyMargins(observed: readonly NestedNumbers[]): NestedNumbers[]
```

**See Also:** [`contingencyAssociation`](contingencyAssociation.md) · [`crosstab`](crosstab.md) · [`expectedFreq`](expectedFreq.md) · [`oddsRatio`](../m-w/oddsRatio.md) · [`relativeRisk`](../m-w/relativeRisk.md)
<!-- END GENERATED -->

Marginal sums of a contingency table along every axis.

## Details

- `contingencyMargins(observed)` matches `scipy.stats.contingency.margins`: for an R x C 2-D table it returns `[rowSums, colSums]`, where the row-sum array has shape `[R, 1]` and the column-sum array shape `[1, C]` (SciPy's broadcasting-ready marginal shapes).
- N-D tables are supported: the result holds one marginal array per axis, each reshaped to keep its axis and shrink the others to length `1`.

## Examples

### Basic Examples

```ts
contingencyMargins([
  [1, 2],
  [3, 4],
]); // => [[[3], [7]], [[4, 6]]]
```

## See Also

[`expectedFreq`](expectedFreq.md) multiplies these marginals out under independence.
