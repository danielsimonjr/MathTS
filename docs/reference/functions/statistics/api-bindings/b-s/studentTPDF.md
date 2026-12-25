# studentTPDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
studentTPDF(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
studentTPDF(args_0: number, args_1: number): number
studentTPDF(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`bernoulliPMF`](bernoulliPMF.md) · [`betaPDF`](betaPDF.md) · [`binomialPMF`](binomialPMF.md) · [`entropy`](entropy.md) · [`exponentialCDF`](exponentialCDF.md) · [`exponentialPDF`](exponentialPDF.md) · [`gammaPDF`](gammaPDF.md) · [`geometricPMF`](geometricPMF.md)
<!-- END GENERATED -->

Student-t density `f(x; nu)` at `x` with `nu > 0` degrees of freedom.

## Details

- The density is `Gamma((nu+1)/2) / (sqrt(nu*pi) Gamma(nu/2)) (1 + x^2/nu)^(-(nu+1)/2)`; an array call computes the normalizing constant once.

## Examples

### Basic Examples

```ts
studentTPDF(0, 5); // => 0.3796066898224941
```

## See Also

[`studentTTest`](../../tests-of-significance/s-t/studentTTest.md) tests with the same law; [`noncentralChi2PDF`](noncentralChi2PDF.md) takes the Float64Array form.
