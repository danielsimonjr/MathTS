# wishartSample

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/multivariate-sampling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/multivariate-sampling.ts)

**Surfaces:** functions export

**Usage**

```ts
wishartSample(df: number, scale: readonly (readonly number[])[], n?: number, opts?: SampleSeedOptions): number[][][]
wishartSample(df: number, scale: VectorMatrix, n?: number, opts?: SampleSeedOptions): OutputMatrix[]
```

**See Also:** [`dirichletPdf`](../c-e/dirichletPdf.md) · [`dirichletSample`](../c-e/dirichletSample.md)
<!-- END GENERATED -->

Draws from a Wishart law by the Bartlett decomposition.

## Details

- Each draw is `W = (L·A)(L·A)ᵀ` where `L = chol(scale)` and `A` holds `sqrt(χ²(df − i))` on its diagonal and standard normals below; a single draw is a symmetric positive-definite matrix drawn around `df·scale`.
- Arguments are `(df, scale, n?, opts?)`; `{ seed }` makes the draws reproducible.

## Examples

### Basic Examples

```ts
wishartSample(
  5,
  [
    [2, 1],
    [1, 2],
  ],
  1,
  { seed: 7 }
);
// => [[[21.474316017837875, 10.636626668385253], [10.636626668385253, 17.889409267416017]]]
```

## See Also

[`dirichletSample`](../c-e/dirichletSample.md) shares the seeded sampler.
