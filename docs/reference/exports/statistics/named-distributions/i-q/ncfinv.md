# ncfinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
ncfinv(p: NumericArg, ...params: NumericArg[]) => NumericResult
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md) · [`nctrnd`](nctrnd.md)
<!-- END GENERATED -->

Noncentral F quantile: `ncfinv(p, nu1, nu2, delta)`.

## Details

- The positive numerator and denominator degrees of freedom are `nu1` and `nu2`. Setting the nonnegative noncentrality `delta` to zero recovers the central F quantile.

## Examples

### Basic Examples

```ts
ncfinv(0.9, 5, 10, 2); // => 3.495347889739011
```

## See Also

[`ncfpdf`](ncfpdf.md) is the density.
