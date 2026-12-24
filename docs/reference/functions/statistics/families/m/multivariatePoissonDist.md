# multivariatePoissonDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/joint-families/count-vectors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/joint-families/count-vectors.ts)

**Surfaces:** functions export

**Usage**

```ts
multivariatePoissonDist(mu0: number, mu: ArrayLike<number>): JointDistribution
```

**See Also:** [`multivariateHypergeometricDist`](multivariateHypergeometricDist.md) · [`negativeMultinomialDist`](../n-o/negativeMultinomialDist.md)
<!-- END GENERATED -->

Multivariate Poisson distribution with a common part.

## Details

- `X_i = Y_0 + Y_i` for independent Poisson variables with means `mu0` and `mu[i]`.
- `mu0` is the covariance of every pair.

## Examples

### Basic Examples

```ts
multivariatePoissonDist(1, [2, 3]).mean; // => [3, 4]
multivariatePoissonDist(1, [2, 3]).cov; // => [[3, 1], [1, 4]]
```

## See Also

[`poissonDist`](../p-q/poissonDist.md), [`multivariateHypergeometricDist`](../m/multivariateHypergeometricDist.md), [`negativeMultinomialDist`](../n-o/negativeMultinomialDist.md), and [`multinomialDist`](../m/multinomialDist.md).
