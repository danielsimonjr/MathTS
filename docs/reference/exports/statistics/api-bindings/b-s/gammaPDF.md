# gammaPDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gammaPDF(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
gammaPDF(args_0: Float64Array<ArrayBufferLike>, args_1: number, args_2: number): Float64Array<ArrayBufferLike>
gammaPDF(args_0: number, args_1: number): number
gammaPDF(args_0: number, args_1: number, args_2: number): number
gammaPDF(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`bernoulliPMF`](bernoulliPMF.md) · [`betaPDF`](betaPDF.md) · [`binomialPMF`](binomialPMF.md) · [`entropy`](entropy.md) · [`exponentialCDF`](exponentialCDF.md) · [`exponentialPDF`](exponentialPDF.md) · [`geometricPMF`](geometricPMF.md) · [`jsDivergence`](jsDivergence.md)
<!-- END GENERATED -->

Gamma density with the positional third parameter reading as the rate.

## Details

- Signatures: `gammaPDF(x, shape)` (rate 1), `gammaPDF(x, shape, rate)` and SciPy-style `gammaPDF(x, shape, { scale })`; a Float64Array maps element-wise.
- Both parameters must be positive and finite.

## Examples

### Basic Examples

```ts
gammaPDF(1, 2); // => 0.36787944117144233
```

## See Also

[`gamrnd`](../../named-distributions/b-h/gamrnd.md) draws; [`gppdf`](../../named-distributions/b-h/gppdf.md) tails it.
