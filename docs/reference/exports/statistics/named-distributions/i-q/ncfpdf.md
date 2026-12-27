# ncfpdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
ncfpdf(x: NumericArg, ...params: NumericArg[]) => NumericResult
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md) · [`nctrnd`](nctrnd.md)
<!-- END GENERATED -->

Noncentral F density: `ncfpdf(x, nu1, nu2, delta)`.

## Details

- The nonnegative parameter `delta` is the noncentrality of the numerator chi-square variable. An array of evaluation points `x` gives one density per point.

## Examples

### Basic Examples

```ts
ncfpdf([0.5, 1], 5, 20, 10); // => [0.0458868921470611, 0.14331455379195382]
```

## See Also

[`ncfstat`](ncfstat.md) gives the moments.
