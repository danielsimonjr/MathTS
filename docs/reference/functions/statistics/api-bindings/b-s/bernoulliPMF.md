# bernoulliPMF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bernoulliPMF(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
bernoulliPMF(args_0: number, args_1: number): number
bernoulliPMF(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`betaPDF`](betaPDF.md) · [`binomialPMF`](binomialPMF.md) · [`entropy`](entropy.md) · [`exponentialCDF`](exponentialCDF.md) · [`exponentialPDF`](exponentialPDF.md) · [`gammaPDF`](gammaPDF.md) · [`geometricPMF`](geometricPMF.md) · [`jsDivergence`](jsDivergence.md)
<!-- END GENERATED -->

Bernoulli mass: `p` at `k = 1` and `1 - p` at `k = 0`.

## Details

- `k` is the outcome (0 or 1) and `p` the success probability in [0, 1]; a Float64Array of outcomes maps element-wise.

## Examples

### Basic Examples

```ts
bernoulliPMF(1, 0.7); // => 0.7
```

## See Also

[`geometricPMF`](geometricPMF.md) repeats the trials; [`bernoulli`](../../counting/b-s/bernoulli.md) gives the numbers of the family.
