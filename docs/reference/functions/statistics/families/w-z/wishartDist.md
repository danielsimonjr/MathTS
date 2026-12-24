# wishartDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/matrix-families/gaussian-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/matrix-families/gaussian-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
wishartDist(df: number, scale: readonly (readonly number[])[]): MatrixVariateDistribution
```

**See Also:** [`inverseWishartDist`](../h-j/inverseWishartDist.md) · [`matrixNormalDist`](../m/matrixNormalDist.md) · [`matrixTDist`](../m/matrixTDist.md)
<!-- END GENERATED -->

Wishart distribution: the law of `G G'` for a matrix `G` with normal columns.

## Details

- `df` is a real number above `p - 1`; `scale` is a symmetric positive definite `p x p` matrix.
- The mean is `df * scale`; the density is over the entries on and below the diagonal.

## Examples

### Basic Examples

```ts
wishartDist(5, [
  [2, 0.5],
  [0.5, 1],
]).mean; // => [[10, 2.5], [2.5, 5]]
```

## See Also

[`inverseWishartDist`](../h-j/inverseWishartDist.md), [`matrixNormalDist`](../m/matrixNormalDist.md), [`marchenkoPasturDist`](../m/marchenkoPasturDist.md), and [`matrixPropertyDist`](../m/matrixPropertyDist.md).
