# ncx2inv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
ncx2inv(p: NumericArg, ...params: NumericArg[]) => NumericResult
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md)
<!-- END GENERATED -->

Noncentral chi-square quantile: `ncx2inv(p, nu, delta)`.

## Details

- Supply the cumulative probability first, then positive degrees of freedom and nonnegative noncentrality. At `delta = 0` this is the ordinary chi-square quantile.

## Examples

### Basic Examples

```ts
ncx2inv(0.9, 2, 1); // => 6.770130260953073
```

## See Also

[`ncx2stat`](ncx2stat.md) gives the moments.
