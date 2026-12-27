# matrixPropertyDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/matrix-families/random-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/matrix-families/random-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
matrixPropertyDist<M>(property: (matrix: M) => number, dist: { sampleWith: MatrixSampler<M>; }, options?: MatrixPropertyOptions): MatrixPropertyDistribution
```

**See Also:** [`orthogonalGroupDist`](../n-o/orthogonalGroupDist.md) · [`randomCorrelationDist`](../r/randomCorrelationDist.md) · [`randomTableDist`](../r/randomTableDist.md) · [`specialOrthogonalGroupDist`](../s/specialOrthogonalGroupDist.md) · [`unitaryGroupDist`](../t-v/unitaryGroupDist.md)
<!-- END GENERATED -->

Distribution of a number computed from a random matrix.

## Details

- `property` is a function of the matrix returning a finite number; `dist` must have `sampleWith`.
- The probabilities and moments come from `samples` random matrices (default 10,000), so they carry sampling error.

## Examples

### Basic Examples

```ts
matrixPropertyDist(
  (m) => m[0][0] + m[1][1],
  wishartDist(4, [
    [1, 0],
    [0, 1],
  ])
).sampleCount; // => 10000
```

## See Also

[`wishartDist`](../w-z/wishartDist.md), [`randomCorrelationDist`](../r/randomCorrelationDist.md), [`matrixNormalDist`](../m/matrixNormalDist.md), and [`empiricalDist`](../e-f/empiricalDist.md).
