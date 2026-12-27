# pca

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/pca.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/pca.ts)

**Surfaces:** functions export

**Usage**

```ts
pca(dataInput: NativeMatrixInput<f64[][]>, options?: PcaOptions): PcaResult
```

**See Also:** [`principalComponentAnalysis`](principalComponentAnalysis.md)
<!-- END GENERATED -->

MATLAB-compatible principal component analysis via SVD.

## Details

- `pca(data, options?)` returns the loadings `coeff`, the scores `score`, the covariance eigenvalues `latent`, Hotelling's T^2 `tsquared`, the percentage of variance `explained` (summing to 100) and the means `mu`.
- Options: `centered`, `weights`, `variableWeights` ('variance' or a positive vector), `numComponents` and `economy`, plus the MATLAB PascalCase aliases.

## Examples

### Basic Examples

```ts
const res = pca([
  [1, 2],
  [3, 4],
  [5, 7],
  [7, 8],
]);
res.explained; // => [99.22799236939467, 0.7720076306053368]
```

## See Also

[`principalComponentAnalysis`](principalComponentAnalysis.md) is the SciPy-style form with fractions.
