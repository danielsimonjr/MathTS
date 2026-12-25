# principalComponentAnalysis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/pca.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/pca.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
principalComponentAnalysis(dataInput: NativeMatrixInput<f64[][]>, kOrOptions?: number | PcaOptions): PCAResult
```

**See Also:** [`pca`](pca.md)
<!-- END GENERATED -->

Principal component analysis, with explained variance as fractions in [0, 1].

## Details

- `principalComponentAnalysis(data, kOrOptions?)` keeps the `(data, k)` call and returns `components`, `coeff`, `explained`, `scores`, `latent`, `tsquared` and `mu`; centering and the observation and variable weights are options.

## Examples

### Basic Examples

```ts
principalComponentAnalysis(
  [
    [1, 2],
    [3, 4],
    [5, 6],
  ],
  1
).components; // => [[0.7071067811865475, 0.7071067811865475]]
```

## See Also

{pca@tests-of-significance} is the MATLAB form with percentages.
