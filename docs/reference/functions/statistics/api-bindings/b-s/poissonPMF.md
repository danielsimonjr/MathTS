# poissonPMF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
poissonPMF(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
poissonPMF(args_0: number, args_1: number): number
poissonPMF(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`bernoulliPMF`](bernoulliPMF.md) · [`betaPDF`](betaPDF.md) · [`binomialPMF`](binomialPMF.md) · [`entropy`](entropy.md) · [`exponentialCDF`](exponentialCDF.md) · [`exponentialPDF`](exponentialPDF.md) · [`gammaPDF`](gammaPDF.md) · [`geometricPMF`](geometricPMF.md)
<!-- END GENERATED -->

Poisson mass `PMF(k; lambda) = exp(-lambda) lambda^k / k!`.

## Details

- `lambda` is the expected count (positive); the computation runs in logarithms, so large `k` or `lambda` neither underflow nor overflow. A Float64Array of counts maps element-wise.

## Examples

### Basic Examples

```ts
poissonPMF(3, 2.5); // => 0.21376301724973648
```

## See Also

[`binomialPMF`](binomialPMF.md) is the finite form; [`PoissonProcess`](../../stochastic-processes/i-p/PoissonProcess.md) (not a public export) is its process.
