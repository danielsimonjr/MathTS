# unitaryGroupDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/matrix-families/random-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/matrix-families/random-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
unitaryGroupDist(dimension: number): MatrixGroupDistribution<Complex[][]>
```

**See Also:** [`matrixPropertyDist`](../m/matrixPropertyDist.md) · [`orthogonalGroupDist`](../n-o/orthogonalGroupDist.md) · [`randomCorrelationDist`](../r/randomCorrelationDist.md) · [`randomTableDist`](../r/randomTableDist.md) · [`specialOrthogonalGroupDist`](../s/specialOrthogonalGroupDist.md)
<!-- END GENERATED -->

Uniform (Haar) distribution on the unitary group `U(n)`.

## Details

- `dimension` is the size of the matrices; `sampleWith` draws a Haar-distributed unitary matrix with `Complex` entries.

## Examples

### Basic Examples

```ts
unitaryGroupDist(2).dimension; // => 2
```

## See Also

[`orthogonalGroupDist`](../n-o/orthogonalGroupDist.md), [`specialOrthogonalGroupDist`](../s/specialOrthogonalGroupDist.md), [`randomCorrelationDist`](../r/randomCorrelationDist.md), and [`circularUnitaryMatrixDist`](../../random-objects/b-g/circularUnitaryMatrixDist.md).
