# multivariateNormal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/multivariate-normal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/multivariate-normal.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
multivariateNormal(mean: number[], covInput: NativeMatrixInput<number[][]>): MultivariateNormalDistribution
```

**See Also:** [`fitMultivariateNormal`](../e-f/fitMultivariateNormal.md)
<!-- END GENERATED -->

Multivariate normal distribution with mean vector `mean` and covariance `cov`.

## Details

- `cov` is a `k x k` symmetric positive-definite matrix matching `mean`.
- The density uses a Cholesky factorization; `cdf(x)` is `P(X <= x)`.

## Examples

### Basic Examples

```ts
multivariateNormal(
  [0, 0],
  [
    [1, 0.5],
    [0.5, 2],
  ]
).pdf([0, 0]); // => 0.12030982838508356
multivariateNormal(
  [0, 0],
  [
    [1, 0],
    [0, 1],
  ]
).cdf([0, 0]); // => 0.25
```

## See Also

[`binormalDist`](../a-b/binormalDist.md), [`multivariateTDist`](../m/multivariateTDist.md), [`logMultinormalDist`](../k-l/logMultinormalDist.md), and [`marginalDist`](../m/marginalDist.md).
