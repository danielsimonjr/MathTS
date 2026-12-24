# mvnSample

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/mvn.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/mvn.ts)

**Surfaces:** functions export

**Usage**

```ts
mvnSample(mean: MvnVector, cov: MvnCov, n: number, opts?: MvnSampleOptions): number[][]
mvnSample(mean: VectorMatrix, cov: MvnCov | VectorMatrix, n: number, opts?: MvnSampleOptions): OutputMatrix
mvnSample(mean: MvnVector, cov: VectorMatrix, n: number, opts?: MvnSampleOptions): OutputMatrix
```

**See Also:** [`mvnPdf`](mvnPdf.md)
<!-- END GENERATED -->

Draws from a multivariate-normal law by Cholesky sampling.

## Details

- Draws `x = μ + L·z` for standard normal `z`, with `Σ = LLᵀ` from the existing public `cholesky` factorization.
- Arguments are `(mean, cov, n?, opts?)`; `{ seed }` makes the draws reproducible.

## Examples

### Basic Examples

```ts
mvnSample(
  [0, 0],
  [
    [1, 0],
    [0, 1],
  ],
  2,
  { seed: 7 }
);
// => [[1.5596031087999958, -0.40027912442050595], [-3.2707851356272, -0.017713165246497582]]
```

## See Also

[`mvnPdf`](mvnPdf.md) evaluates the density.
