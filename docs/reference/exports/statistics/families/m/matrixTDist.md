# matrixTDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/matrix-families/gaussian-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/matrix-families/gaussian-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
matrixTDist(mean: readonly (readonly number[])[], rowSpread: readonly (readonly number[])[], colSpread: readonly (readonly number[])[], df: number): MatrixVariateDistribution
```

**See Also:** [`inverseWishartDist`](../h-j/inverseWishartDist.md) · [`matrixNormalDist`](matrixNormalDist.md) · [`wishartDist`](../w-z/wishartDist.md)
<!-- END GENERATED -->

Matrix t distribution.

## Details

- `mean` is the location matrix (`n x p`); `rowSpread` and `colSpread` are positive definite; `df > 0`.
- For one row or one column it is a multivariate t law.

## Examples

### Basic Examples

```ts
matrixTDist([[0]], [[1]], [[3]], 3).pdf([[0]]); // => 0.36755259694786124
```

## See Also

[`matrixNormalDist`](../m/matrixNormalDist.md), [`multivariateTDist`](../m/multivariateTDist.md), [`inverseWishartDist`](../h-j/inverseWishartDist.md), and [`wishartDist`](../w-z/wishartDist.md).
