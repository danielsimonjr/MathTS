# normalCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
normalCDF(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
normalCDF(args_0: Float64Array<ArrayBufferLike>, args_1: number, args_2: number): Float64Array<ArrayBufferLike>
normalCDF(args_0: number): number
normalCDF(args_0: number, args_1: number, args_2: number): number
normalCDF(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`bernoulliPMF`](bernoulliPMF.md) · [`betaPDF`](betaPDF.md) · [`binomialPMF`](binomialPMF.md) · [`entropy`](entropy.md) · [`exponentialCDF`](exponentialCDF.md) · [`exponentialPDF`](exponentialPDF.md) · [`gammaPDF`](gammaPDF.md) · [`geometricPMF`](geometricPMF.md)
<!-- END GENERATED -->

Normal (Gaussian) cumulative probability `P(X <= x)`.

## Details

- Signatures: `normalCDF(x)`, `normalCDF(x, mu, sigma)` (defaults `mu = 0`, `sigma = 1`), each over a number or a Float64Array.

## Examples

### Basic Examples

```ts
normalCDF(0); // => 0.5
normalCDF(1.96); // => 0.9750021048517794
```

## See Also

[`normalPDF`](normalPDF.md) is the density; [`ztest`](../../matlab-inference/k-z/ztest.md) uses the same law.
