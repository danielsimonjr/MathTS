# mvtpdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/multivariate-families/matlab-multivariate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/multivariate-families/matlab-multivariate.ts)

**Surfaces:** functions export

**Usage**

```ts
mvtpdf(x: NumericArg, C: NumericArg, df: NumericArg): number | number[]
```

**See Also:** [`mnpdf`](mnpdf.md) · [`mnrnd`](mnrnd.md) · [`mvncdf`](mvncdf.md) · [`mvtcdf`](mvtcdf.md) · [`mvtrnd`](mvtrnd.md)
<!-- END GENERATED -->

Multivariate t density (MATLAB `mvtpdf`).

## Details

- `x` is one point (or one per row); `C` is a correlation matrix (a covariance matrix is rescaled); `df` the degrees of freedom.

## Examples

### Basic Examples

```ts
mvtpdf(
  [0, 0],
  [
    [1, 0],
    [0, 1],
  ],
  2
); // => 0.15915494309189548
```

## See Also

[`multivariateTDist`](../m/multivariateTDist.md), [`mvtcdf`](../m/mvtcdf.md), [`mvncdf`](../m/mvncdf.md), and [`mvtrnd`](../m/mvtrnd.md).
