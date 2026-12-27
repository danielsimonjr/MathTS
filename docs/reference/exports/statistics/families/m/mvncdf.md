# mvncdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/multivariate-families/matlab-multivariate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/multivariate-families/matlab-multivariate.ts)

**Surfaces:** functions export

**Usage**

```ts
mvncdf(...args: (NumericArg | MvnCdfOptions)[]): number | number[]
```

**See Also:** [`mnpdf`](mnpdf.md) · [`mnrnd`](mnrnd.md) · [`mvtcdf`](mvtcdf.md) · [`mvtpdf`](mvtpdf.md) · [`mvtrnd`](mvtrnd.md)
<!-- END GENERATED -->

Multivariate normal distribution function (MATLAB `mvncdf`).

## Details

- Forms are `mvncdf(x)`, `mvncdf(x, mu, Sigma)` and `mvncdf(xl, xu, mu, Sigma)`.
- `Sigma` may be a vector of variances (a diagonal covariance).

## Examples

### Basic Examples

```ts
mvncdf(
  [0, 0],
  [0, 0],
  [
    [1, 0.5],
    [0.5, 1],
  ]
); // => 0.3333333333333333
```

## See Also

[`multivariateNormal`](../m/multivariateNormal.md), [`mvtcdf`](../m/mvtcdf.md), [`mvtpdf`](../m/mvtpdf.md), and [`binormalDist`](../a-b/binormalDist.md).
