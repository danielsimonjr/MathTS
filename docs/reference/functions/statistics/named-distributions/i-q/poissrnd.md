# poissrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
poissrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md)
<!-- END GENERATED -->

Poisson random numbers: `poissrnd(lambda, ...size)`.

## Details

- `lambda = 0` gives 0.

## Examples

### Basic Examples

```ts
rng('default');
poissrnd(2); // => 2
```

## See Also

[`poissonPMF`](../../api-bindings/b-s/poissonPMF.md) is the mass; [`poissfit`](../../matlab-fitting/b-w/poissfit.md) fits the mean.
