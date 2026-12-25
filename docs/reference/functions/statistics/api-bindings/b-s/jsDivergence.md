# jsDivergence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
jsDivergence(...args: unknown[]): number
```

**See Also:** [`bernoulliPMF`](bernoulliPMF.md) · [`betaPDF`](betaPDF.md) · [`binomialPMF`](binomialPMF.md) · [`entropy`](entropy.md) · [`exponentialCDF`](exponentialCDF.md) · [`exponentialPDF`](exponentialPDF.md) · [`gammaPDF`](gammaPDF.md) · [`geometricPMF`](geometricPMF.md)
<!-- END GENERATED -->

Jensen-Shannon divergence of two discrete distributions (always finite and symmetric).

## Details

- `jsDivergence(P, Q)` takes two probability vectors of equal length; it is symmetric and never infinite, unlike the Kullback-Leibler form.

## Examples

### Basic Examples

```ts
jsDivergence([0.5, 0.5], [0.9, 0.1]); // => 0.1467931024360521
```

## See Also

[`kldivergence`](kldivergence.md) is the directed form; [`mmdtest`](../../matlab-two-sample/k-r/mmdtest.md) tests samples instead of laws.
