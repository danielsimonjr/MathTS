# invGaussDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/inverse-gaussian.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/inverse-gaussian.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
invGaussDist(mu: number, lambda: number): Distribution
```

<!-- END GENERATED -->

Inverse-Gaussian (Wald) distribution with mean `mu` and shape `lambda`.

## Details

- The mean `mu` and shape `lambda` must both be positive.
- The mean is `mu` directly (not the SciPy shifted mean); the variance is `mu^3/lambda`.
- The skewness is `3 sqrt(mu/lambda)` and the excess kurtosis is `15 mu/lambda`.

## Examples

### Basic Examples

```ts
invGaussDist(1, 1).pdf(1); // => 0.3989422804014327
invGaussDist(1, 1).cdf(1); // => 0.6681020012231713
invGaussDist(1, 1).mean; // => 1
invGaussDist(1, 1).variance; // => 1
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`reciprocalInverseGaussianDist`](../r/reciprocalInverseGaussianDist.md), [`normalInverseGaussianDist`](../n-o/normalInverseGaussianDist.md), and [`generalizedInverseGaussianDist`](../g/generalizedInverseGaussianDist.md).
