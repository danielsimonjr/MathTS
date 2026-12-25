# entropy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
entropy(args_0: Float64Array<ArrayBufferLike>): number
entropy(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): number
entropy(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>, args_2: number): number
entropy(...args: unknown[]): number
```

**See Also:** [`bernoulliPMF`](bernoulliPMF.md) · [`betaPDF`](betaPDF.md) · [`binomialPMF`](binomialPMF.md) · [`exponentialCDF`](exponentialCDF.md) · [`exponentialPDF`](exponentialPDF.md) · [`gammaPDF`](gammaPDF.md) · [`geometricPMF`](geometricPMF.md) · [`jsDivergence`](jsDivergence.md)
<!-- END GENERATED -->

Shannon entropy of a probability vector.

## Details

- `entropy(P)` sums `-p log p` over the entries, in bits (base 2) by default; `entropy(P, Q)` adds the Kullback-Leibler form, and an options base switches the logarithm.

## Examples

### Basic Examples

```ts
entropy([0.5, 0.5]); // => 1
entropy([0.25, 0.75]); // => 0.8112781244591328
```

## See Also

[`jsDivergence`](jsDivergence.md) symmetrizes it; [`kldivergence`](kldivergence.md) is the directed form.
