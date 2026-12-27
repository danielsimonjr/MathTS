# exponentialCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
exponentialCDF(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
exponentialCDF(args_0: number, args_1: number): number
exponentialCDF(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`bernoulliPMF`](bernoulliPMF.md) · [`betaPDF`](betaPDF.md) · [`binomialPMF`](binomialPMF.md) · [`entropy`](entropy.md) · [`exponentialPDF`](exponentialPDF.md) · [`gammaPDF`](gammaPDF.md) · [`geometricPMF`](geometricPMF.md) · [`jsDivergence`](jsDivergence.md)
<!-- END GENERATED -->

Exponential cumulative probability `P(X <= x) = 1 - exp(-lambda * x)`.

## Details

- For a waiting time with positive rate `lambda`, the mean is `1 / lambda`. At one mean waiting time the cumulative probability is `1 - exp(-1)`. A `Float64Array` maps elementwise.

## Examples

### Basic Examples

```ts
exponentialCDF(1, 1); // => 0.6321205588285577
```

## See Also

[`exponentialPDF`](exponentialPDF.md) is the density; [`reliabilityDist`](../../process-distributions/r-s/reliabilityDist.md) builds systems of such lifetimes.
