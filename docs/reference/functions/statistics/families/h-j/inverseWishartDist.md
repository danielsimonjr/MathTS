# inverseWishartDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/matrix-families/gaussian-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/matrix-families/gaussian-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
inverseWishartDist(df: number, scale: readonly (readonly number[])[]): MatrixVariateDistribution
```

**See Also:** [`matrixNormalDist`](../m/matrixNormalDist.md) · [`matrixTDist`](../m/matrixTDist.md) · [`wishartDist`](../w-z/wishartDist.md)
<!-- END GENERATED -->

Inverse Wishart distribution: the law of the inverse of a Wishart matrix.

## Details

- `df` is a real number above `p - 1`; `scale` is symmetric positive definite.
- The mean exists for `df > p + 1`.

## Examples

### Basic Examples

```ts
inverseWishartDist(6, [
  [2, 0.5],
  [0.5, 1],
]).mean; // => [[0.6666666666666666, 0.16666666666666666], [0.16666666666666666, 0.3333333333333333]]
```

## See Also

[`wishartDist`](../w-z/wishartDist.md), [`inverseGammaDist`](../h-j/inverseGammaDist.md), [`matrixNormalDist`](../m/matrixNormalDist.md), and [`matrixTDist`](../m/matrixTDist.md).
