# binomialPMF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
binomialPMF(args_0: Float64Array<ArrayBufferLike>, args_1: number, args_2: number): Float64Array<ArrayBufferLike>
binomialPMF(args_0: number, args_1: number, args_2: number): number
binomialPMF(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`bernoulliPMF`](bernoulliPMF.md) · [`betaPDF`](betaPDF.md) · [`entropy`](entropy.md) · [`exponentialCDF`](exponentialCDF.md) · [`exponentialPDF`](exponentialPDF.md) · [`gammaPDF`](gammaPDF.md) · [`geometricPMF`](geometricPMF.md) · [`jsDivergence`](jsDivergence.md)
<!-- END GENERATED -->

Binomial mass `PMF(k; n, p) = C(n, k) p^k (1-p)^(n-k)`.

## Details

- `n` is the trial count (positive integer) and `p` the success probability in [0, 1]; the mass runs in logarithms, so large `n` is safe. A Float64Array of counts maps element-wise.

## Examples

### Basic Examples

```ts
binomialPMF(3, 10, 0.5); // => 0.11718750000000035
```

## See Also

[`poissonPMF`](poissonPMF.md) is its limit; [`binornd`](../../named-distributions/b-h/binornd.md) draws.
