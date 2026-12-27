# mvtcdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/multivariate-families/matlab-multivariate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/multivariate-families/matlab-multivariate.ts)

**Surfaces:** functions export

**Usage**

```ts
mvtcdf(...args: (NumericArg | MvnCdfOptions)[]): number | number[]
```

**See Also:** [`mnpdf`](mnpdf.md) · [`mnrnd`](mnrnd.md) · [`mvncdf`](mvncdf.md) · [`mvtpdf`](mvtpdf.md) · [`mvtrnd`](mvtrnd.md)
<!-- END GENERATED -->

Multivariate t distribution function (MATLAB `mvtcdf`).

## Details

- Forms are `mvtcdf(x, C, df)` and `mvtcdf(xl, xu, C, df)`; `C` is a correlation matrix.

## Examples

### Basic Examples

```ts
mvtcdf(
  [0, 0],
  [
    [1, 0.5],
    [0.5, 1],
  ],
  3
); // => 0.3333333333333333
```

## See Also

[`multivariateTDist`](../m/multivariateTDist.md), [`mvtpdf`](../m/mvtpdf.md), [`mvncdf`](../m/mvncdf.md), and [`mvtrnd`](../m/mvtrnd.md).
