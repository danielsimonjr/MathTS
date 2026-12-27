# matrixNormalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/matrix-families/gaussian-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/matrix-families/gaussian-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
matrixNormalDist(mean: readonly (readonly number[])[], rowCov: readonly (readonly number[])[], colCov: readonly (readonly number[])[]): MatrixVariateDistribution
```

**See Also:** [`inverseWishartDist`](../h-j/inverseWishartDist.md) · [`matrixTDist`](matrixTDist.md) · [`wishartDist`](../w-z/wishartDist.md)
<!-- END GENERATED -->

Matrix normal distribution: an `n x p` matrix with normal entries.

## Details

- `mean` is `n x p`; `rowCov` and `colCov` are symmetric positive definite.
- The covariance is `cov(X_ij, X_kl) = rowCov[i][k] colCov[j][l]`.

## Examples

### Basic Examples

```ts
matrixNormalDist(
  [[0, 0]],
  [[1]],
  [
    [1, 0],
    [0, 1],
  ]
).pdf([[0, 0]]); // => 0.15915494309189537
matrixNormalDist(
  [[0, 0]],
  [[1]],
  [
    [1, 0],
    [0, 1],
  ]
).mean; // => [[0, 0]]
```

## See Also

[`matrixTDist`](../m/matrixTDist.md), [`multivariateNormal`](../m/multivariateNormal.md), [`wishartDist`](../w-z/wishartDist.md), and [`matrixPropertyDist`](../m/matrixPropertyDist.md).
