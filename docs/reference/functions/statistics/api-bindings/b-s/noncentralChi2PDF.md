# noncentralChi2PDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
noncentralChi2PDF(args_0: Float64Array<ArrayBufferLike>, args_1: number, args_2: number): Float64Array<ArrayBufferLike>
noncentralChi2PDF(args_0: number, args_1: number, args_2: number): number
noncentralChi2PDF(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`bernoulliPMF`](bernoulliPMF.md) · [`betaPDF`](betaPDF.md) · [`binomialPMF`](binomialPMF.md) · [`entropy`](entropy.md) · [`exponentialCDF`](exponentialCDF.md) · [`exponentialPDF`](exponentialPDF.md) · [`gammaPDF`](gammaPDF.md) · [`geometricPMF`](geometricPMF.md)
<!-- END GENERATED -->

Noncentral chi-squared density `f(x; k, lambda)`.

## Details

- The Poisson mixture of central densities is summed in logarithms from its largest term, and large arguments use the uniform expansion of the Bessel function, so a large non-centrality `lambda` neither underflows nor truncates the sum.
- `df` must be positive, `ncp` non-negative; `x <= 0` gives 0.

## Examples

### Basic Examples

```ts
noncentralChi2PDF(1, 2, 1); // => 0.23287980379682038
```

## See Also

[`ncx2inv`](../../named-distributions/i-q/ncx2inv.md) inverts the same law; [`studentTPDF`](studentTPDF.md) is the t form.
