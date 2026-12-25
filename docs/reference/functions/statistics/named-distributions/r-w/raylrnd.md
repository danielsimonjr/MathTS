# raylrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
raylrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`lognrnd`](../i-q/lognrnd.md) · [`nbinrnd`](../i-q/nbinrnd.md) · [`ncfinv`](../i-q/ncfinv.md) · [`ncfpdf`](../i-q/ncfpdf.md) · [`ncfrnd`](../i-q/ncfrnd.md) · [`ncfstat`](../i-q/ncfstat.md) · [`nctinv`](../i-q/nctinv.md) · [`nctpdf`](../i-q/nctpdf.md)
<!-- END GENERATED -->

Rayleigh random numbers: `raylrnd(b, ...size)`.

## Details

- `b` is the scale.

## Examples

### Basic Examples

```ts
rng('default');
raylrnd(1); // => 1.8362499727061583
```

## See Also

[`raylfit`](../../matlab-fitting/b-w/raylfit.md) fits the scale.
