# normalPDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
normalPDF(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
normalPDF(args_0: Float64Array<ArrayBufferLike>, args_1: number, args_2: number): Float64Array<ArrayBufferLike>
normalPDF(args_0: number): number
normalPDF(args_0: number, args_1: number, args_2: number): number
normalPDF(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`bernoulliPMF`](bernoulliPMF.md) · [`betaPDF`](betaPDF.md) · [`binomialPMF`](binomialPMF.md) · [`entropy`](entropy.md) · [`exponentialCDF`](exponentialCDF.md) · [`exponentialPDF`](exponentialPDF.md) · [`gammaPDF`](gammaPDF.md) · [`geometricPMF`](geometricPMF.md)
<!-- END GENERATED -->

Normal (Gaussian) density `PDF(x; mu, sigma)` with `mu = 0` and `sigma = 1` by default.

## Details

- Signatures: `normalPDF(x)`, `normalPDF(x, mu, sigma)`; a Float64Array maps element-wise, with the normalizing constant evaluated per element for a scalar call.
- `sigma` must be positive; a `NaN` `x` gives `NaN`.

## Examples

### Basic Examples

```ts
normalPDF(0); // => 0.3989422804014327
normalPDF(1, 0, 2); // => 0.17603266338214976
```

## See Also

[`normalCDF`](normalCDF.md) integrates it; [`normrnd`](../../named-distributions/i-q/normrnd.md) draws from the law.
