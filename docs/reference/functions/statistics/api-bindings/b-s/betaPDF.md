# betaPDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
betaPDF(args_0: Float64Array<ArrayBufferLike>, args_1: number, args_2: number): Float64Array<ArrayBufferLike>
betaPDF(args_0: number, args_1: number, args_2: number): number
betaPDF(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`bernoulliPMF`](bernoulliPMF.md) · [`binomialPMF`](binomialPMF.md) · [`entropy`](entropy.md) · [`exponentialCDF`](exponentialCDF.md) · [`exponentialPDF`](exponentialPDF.md) · [`gammaPDF`](gammaPDF.md) · [`geometricPMF`](geometricPMF.md) · [`jsDivergence`](jsDivergence.md)
<!-- END GENERATED -->

Beta density on (0, 1) with shapes `alpha`, `beta`.

## Details

- `f(x; a, b) = x^(a-1) (1-x)^(b-1) / B(a, b)`, with both shapes positive; an array call computes the normalizing constant once.

## Examples

### Basic Examples

```ts
betaPDF(0.5, 2, 2); // => 1.5
```

## See Also

[`betainc`](../../probability-laws/b-w/betainc.md) is the incomplete form; [`betafit`](../../matlab-fitting/b-w/betafit.md) fits the shapes.
