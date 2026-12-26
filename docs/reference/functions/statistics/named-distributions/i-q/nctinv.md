# nctinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
nctinv(p: NumericArg, ...params: NumericArg[]) => NumericResult
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctpdf`](nctpdf.md) · [`nctrnd`](nctrnd.md)
<!-- END GENERATED -->

Noncentral t quantile: `nctinv(p, nu, delta)`.

## Details

- The degrees of freedom `nu` must be positive. The noncentrality `delta` can have either sign. At `delta = 0` the median is zero by symmetry.

## Examples

### Basic Examples

```ts
nctinv(0.9, 5, 2); // => 4.301284511277611
```

### Properties and Relations

A central t law has equal probability on either side of zero.

```ts
nctinv(0.5, 10, 0); // => 0
```

## See Also

[`nctpdf`](nctpdf.md) is the density.
