# randomCorrelationDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/matrix-families/random-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/matrix-families/random-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
randomCorrelationDist(eigenvalues: ArrayLike<number>, options?: { tolerance?: number; }): CorrelationDistribution
```

**See Also:** [`matrixPropertyDist`](../m/matrixPropertyDist.md) · [`orthogonalGroupDist`](../n-o/orthogonalGroupDist.md) · [`randomTableDist`](randomTableDist.md) · [`specialOrthogonalGroupDist`](../s/specialOrthogonalGroupDist.md) · [`unitaryGroupDist`](../t-v/unitaryGroupDist.md)
<!-- END GENERATED -->

Random correlation matrices with given eigenvalues.

## Details

- `eigenvalues` are non-negative with a sum equal to their number; they are scaled to it.
- `sampleWith` draws a correlation matrix with those eigenvalues.

## Examples

### Basic Examples

```ts
randomCorrelationDist([0.5, 0.8, 1.2, 1.5]).eigenvalues; // => [0.5, 0.8, 1.2, 1.5]
```

## See Also

[`orthogonalGroupDist`](../n-o/orthogonalGroupDist.md), [`randomTableDist`](../r/randomTableDist.md), [`matrixPropertyDist`](../m/matrixPropertyDist.md), and [`wishartDist`](../w-z/wishartDist.md).
