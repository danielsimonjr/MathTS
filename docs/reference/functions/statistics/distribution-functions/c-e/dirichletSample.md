# dirichletSample

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/multivariate-sampling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/multivariate-sampling.ts)

**Surfaces:** functions export

**Usage**

```ts
dirichletSample(alpha: readonly number[], n?: number, opts?: SampleSeedOptions): number[][]
dirichletSample(alpha: VectorMatrix, n?: number, opts?: SampleSeedOptions): OutputMatrix
```

**See Also:** [`dirichletPdf`](dirichletPdf.md) · [`wishartSample`](../r-w/wishartSample.md)
<!-- END GENERATED -->

Draws from a Dirichlet(`alpha`) law by the gamma-normalization method.

## Details

- Each draw is a length-k vector on the simplex (non-negative, summing to 1), from `n` gamma draws normalized to their sum.
- `alpha` needs at least 2 finite positive concentrations.
- `{ seed }` makes the draws reproducible; without it they are not.

## Examples

### Basic Examples

```ts
const d = dirichletSample([2, 3, 5], 10000, { seed: 42 });
d[0][0]; // => 0.32793030147530583
d[1][2]; // => 0.6918518658692661
```

## See Also

[`dirichletPdf`](dirichletPdf.md) evaluates the density of a point.
