# mvtrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/multivariate-families/matlab-multivariate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/multivariate-families/matlab-multivariate.ts)

**Surfaces:** functions export

**Usage**

```ts
mvtrnd(C: NumericArg, df: NumericArg, n?: number, options?: StreamOptions): number[][]
```

**See Also:** [`mnpdf`](mnpdf.md) · [`mnrnd`](mnrnd.md) · [`mvncdf`](mvncdf.md) · [`mvtcdf`](mvtcdf.md) · [`mvtpdf`](mvtpdf.md)
<!-- END GENERATED -->

Multivariate t random vectors (MATLAB `mvtrnd`).

## Details

- `C` is a correlation matrix (a covariance matrix is rescaled), `df` the degrees of freedom, and `n` the number of rows.
- The output is `n` rows; `options.seed` or `options.stream` sets the source.

## Examples

### Basic Examples

```ts
mvtrnd(
  [
    [1, 0.8],
    [0.8, 1],
  ],
  3,
  100,
  { seed: 1 }
).length; // => 100
```

## See Also

[`multivariateTDist`](../m/multivariateTDist.md), [`mvtpdf`](../m/mvtpdf.md), [`mvtcdf`](../m/mvtcdf.md), and [`mnrnd`](../m/mnrnd.md).
