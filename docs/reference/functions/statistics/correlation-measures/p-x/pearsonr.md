# pearsonr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-tests.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pearsonr(x: Vec | VectorMatrix, y: Vec | VectorMatrix): CorrelationTestResult
```

**See Also:** [`kendallTauTest`](../a-n/kendallTauTest.md) · [`kendalltau`](../a-n/kendalltau.md) · [`linregress`](../a-n/linregress.md) · [`spearmanr`](spearmanr.md)
<!-- END GENERATED -->

Pearson r and its two-tailed p-value (the SciPy name).

## Details

- Pair observations by position. The returned `coefficient` measures linear association, and `pValue` tests zero population correlation. A perfect increasing line has coefficient 1.

## Examples

### Basic Examples

```ts
pearsonr([1, 2, 3, 4, 5], [2, 4, 5, 8, 10]); // => { coefficient: 0.9901475429766744, pValue: 0.0011722164447168701 }
```

## See Also

[`pearsonCorrelationTest`](pearsonCorrelationTest.md) adds the Fisher-z interval.
