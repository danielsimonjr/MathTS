# exponentialPDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
exponentialPDF(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
exponentialPDF(args_0: number, args_1: number): number
exponentialPDF(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`bernoulliPMF`](bernoulliPMF.md) · [`betaPDF`](betaPDF.md) · [`binomialPMF`](binomialPMF.md) · [`entropy`](entropy.md) · [`exponentialCDF`](exponentialCDF.md) · [`gammaPDF`](gammaPDF.md) · [`geometricPMF`](geometricPMF.md) · [`jsDivergence`](jsDivergence.md)
<!-- END GENERATED -->

Exponential density `PDF(x; lambda) = lambda * exp(-lambda * x)` for `x >= 0`.

## Details

- The positive rate `lambda` is the reciprocal of the mean waiting time. The density is highest at zero, where it equals `lambda`. A `Float64Array` maps elementwise.

## Examples

### Basic Examples

```ts
exponentialPDF(1, 1); // => 0.36787944117144233
```

## See Also

[`exponentialCDF`](exponentialCDF.md) integrates it; [`exprnd`](../../named-distributions/b-h/exprnd.md) draws waits.
