# multivariateTDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/multivariate-families/multivariate-t.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/multivariate-families/multivariate-t.ts)

**Surfaces:** functions export

**Usage**

```ts
multivariateTDist(loc: number[], shape: number[][], df: number): MultivariateTDistribution
```

<!-- END GENERATED -->

Multivariate Student t distribution.

## Details

- `loc` is the location vector, `shape` the symmetric positive-definite scale matrix, and `df > 0` (`Infinity` for the normal law).
- The covariance is `df/(df-2)` times the scale matrix.

## Examples

### Basic Examples

```ts
multivariateTDist(
  [0, 0],
  [
    [1, 0],
    [0, 1],
  ],
  2
).pdf([0, 0]); // => 0.15915494309189548
multivariateTDist(
  [0, 0],
  [
    [1, 0],
    [0, 1],
  ],
  3
).cov; // => [[3, 0], [0, 3]]
```

## See Also

[`multivariateNormal`](../m/multivariateNormal.md), [`tDist`](../t-v/tDist.md), [`binormalDist`](../a-b/binormalDist.md), and [`matrixTDist`](../m/matrixTDist.md).
