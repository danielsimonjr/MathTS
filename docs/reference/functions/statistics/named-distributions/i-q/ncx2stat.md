# ncx2stat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
ncx2stat(...params: NumericArg[]) => FamilyStatistics
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md)
<!-- END GENERATED -->

Mean and variance of the noncentral chi-square law: `ncx2stat(nu, delta)`.

## Details

- The mean is `nu + delta` and the variance `2 (nu + 2 delta)`, in closed form.

## Examples

### Basic Examples

```ts
ncx2stat(2, 1); // => { mean: 3, variance: 8 }
```

## See Also

{ncx2inv@named-distributions} is the quantile.
