# pearsonCorrelationTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/association-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/association-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
pearsonCorrelationTest(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: PearsonCorrelationTestOptions): PearsonCorrelationTestResult
```

**See Also:** [`blomqvistBetaTest`](../a-n/blomqvistBetaTest.md) · [`chatterjeexi`](../a-n/chatterjeexi.md) · [`goodmanKruskalGammaTest`](../a-n/goodmanKruskalGammaTest.md) · [`hoeffdingDTest`](../a-n/hoeffdingDTest.md) · [`multiscaleGraphcorr`](../a-n/multiscaleGraphcorr.md) · [`pointbiserialr`](pointbiserialr.md) · [`somersd`](somersd.md) · [`spearmanRankTest`](spearmanRankTest.md)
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

{pearsonr@correlation-measures} is the SciPy two-tailed form; {corrcoef@correlation-measures} is the matrix.
