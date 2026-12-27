# nctpdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
nctpdf(x: NumericArg, ...params: NumericArg[]) => NumericResult
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctrnd`](nctrnd.md)
<!-- END GENERATED -->

Noncentral t density: `nctpdf(x, nu, delta)`.

## Details

- The signed noncentrality `delta` shifts the normal numerator before division by a random scale. Changing its sign reflects the density about zero.

## Examples

### Basic Examples

```ts
nctpdf(0, 5, 2); // => 0.05137417888564016
```

## See Also

[`nctstat`](nctstat.md) gives the moments.
