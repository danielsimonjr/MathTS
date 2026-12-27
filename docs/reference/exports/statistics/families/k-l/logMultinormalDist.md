# logMultinormalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/joint-families/composed-vectors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/joint-families/composed-vectors.ts)

**Surfaces:** functions export

**Usage**

```ts
logMultinormalDist(mu: number[], sigma: number[][]): JointDistribution
```

**See Also:** [`marginalDist`](../m/marginalDist.md) · [`normalInverseGammaDist`](../n-o/normalInverseGammaDist.md) · [`productDist`](../p-q/productDist.md) · [`uniformDirectionDist`](../t-v/uniformDirectionDist.md) · [`vonMisesFisherDist`](../t-v/vonMisesFisherDist.md)
<!-- END GENERATED -->

Log-multinormal distribution: the law of `exp(Z)` component by component for a multivariate normal `Z`.

## Details

- `mu` is the mean of the logarithm and `sigma` its symmetric positive-definite covariance matrix.
- The support is the positive orthant.

## Examples

### Basic Examples

```ts
logMultinormalDist(
  [0, 0],
  [
    [1, 0],
    [0, 1],
  ]
).pdf([1, 1]); // => 0.15915494309189537
logMultinormalDist(
  [0, 0],
  [
    [1, 0],
    [0, 1],
  ]
).mean; // => [1.6487212707001282, 1.6487212707001282]
```

## See Also

[`multivariateNormal`](../m/multivariateNormal.md), [`logNormalDist`](../k-l/logNormalDist.md), [`productDist`](../p-q/productDist.md), and [`normalDist`](../n-o/normalDist.md).
