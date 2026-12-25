# pearsonCorrelationTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/association-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/association-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
pearsonCorrelationTest(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: PearsonCorrelationTestOptions): PearsonCorrelationTestResult
```

**See Also:** [`blomqvistBetaTest`](../a-l/blomqvistBetaTest.md) · [`chatterjeexi`](../a-l/chatterjeexi.md) · [`goodmanKruskalGammaTest`](../a-l/goodmanKruskalGammaTest.md) · [`hoeffdingDTest`](../a-l/hoeffdingDTest.md) · [`multiscaleGraphcorr`](multiscaleGraphcorr.md) · [`pointbiserialr`](pointbiserialr.md) · [`somersd`](somersd.md) · [`spearmanRankTest`](spearmanRankTest.md)
<!-- END GENERATED -->

Pearson correlation test with an exact t form, or Fisher z for a hypothesized rho.

## Details

- `pearsonCorrelationTest(x, y, opts?)` tests the coefficient against `rho0` (default 0, with the exact Beta/Student-t of df = n - 2); a nonzero `rho0` uses Fisher's z transformation, and the Fisher-z confidence interval comes back too.

## Examples

### Basic Examples

```ts
pearsonCorrelationTest([1, 2, 3, 4, 5], [2, 4, 6, 8, 10]).statistic; // => 1
```

## See Also

[`pearsonr`](pearsonr.md) is the SciPy two-tailed form; [`corrcoef`](../a-l/corrcoef.md) is the matrix.
