# orthogonalGroupDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/matrix-families/random-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/matrix-families/random-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
orthogonalGroupDist(dimension: number): MatrixGroupDistribution
```

**See Also:** [`matrixPropertyDist`](../m/matrixPropertyDist.md) · [`randomCorrelationDist`](../r/randomCorrelationDist.md) · [`randomTableDist`](../r/randomTableDist.md) · [`specialOrthogonalGroupDist`](../s/specialOrthogonalGroupDist.md) · [`unitaryGroupDist`](../t-v/unitaryGroupDist.md)
<!-- END GENERATED -->

Uniform (Haar) distribution on the orthogonal group `O(n)`.

## Details

- `dimension` is the size of the matrices; `sampleWith` draws a Haar-distributed orthogonal matrix.

## Examples

### Basic Examples

```ts
orthogonalGroupDist(3).dimension; // => 3
```

## See Also

[`specialOrthogonalGroupDist`](../s/specialOrthogonalGroupDist.md), [`unitaryGroupDist`](../t-v/unitaryGroupDist.md), [`randomCorrelationDist`](../r/randomCorrelationDist.md), and [`uniformDirectionDist`](../t-v/uniformDirectionDist.md).
