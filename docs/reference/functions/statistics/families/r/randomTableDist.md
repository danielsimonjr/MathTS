# randomTableDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/matrix-families/random-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/matrix-families/random-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
randomTableDist(row: ArrayLike<number>, col: ArrayLike<number>): RandomTableDistribution
```

**See Also:** [`matrixPropertyDist`](../m/matrixPropertyDist.md) · [`orthogonalGroupDist`](../n-o/orthogonalGroupDist.md) · [`randomCorrelationDist`](randomCorrelationDist.md) · [`specialOrthogonalGroupDist`](../s/specialOrthogonalGroupDist.md) · [`unitaryGroupDist`](../t-v/unitaryGroupDist.md)
<!-- END GENERATED -->

Distribution of a contingency table with fixed margins.

## Details

- `row` and `col` are non-negative integers with the same total.
- The mean table is `row[i] col[j]/n`.

## Examples

### Basic Examples

```ts
randomTableDist([1, 5], [2, 3, 1]).mean; // => [[0.3333333333333333, 0.5, 0.16666666666666666], [1.6666666666666667, 2.5, 0.8333333333333334]]
```

## See Also

[`multivariateHypergeometricDist`](../m/multivariateHypergeometricDist.md), [`randomCorrelationDist`](../r/randomCorrelationDist.md), [`matrixPropertyDist`](../m/matrixPropertyDist.md), and [`multinomialDist`](../m/multinomialDist.md).
