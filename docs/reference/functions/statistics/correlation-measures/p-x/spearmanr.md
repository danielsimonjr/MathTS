# spearmanr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-tests.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
spearmanr(x: Vec | VectorMatrix, y: Vec | VectorMatrix): CorrelationTestResult
```

**See Also:** [`kendallTauTest`](../a-n/kendallTauTest.md) · [`kendalltau`](../a-n/kendalltau.md) · [`linregress`](../a-n/linregress.md) · [`pearsonr`](pearsonr.md)
<!-- END GENERATED -->

Spearman rank correlation with a two-tailed t-test p-value (the SciPy name).

## Details

- The `coefficient` is the Pearson correlation of the ranks. A strictly increasing transformation preserves the ranks and therefore the coefficient. The `pValue` tests for rank association.

## Examples

### Basic Examples

```ts
spearmanr([1, 2, 3, 4, 5], [2, 4, 5, 8, 10]); // => { coefficient: 1, pValue: 0 }
```

## See Also

[`spearmanrho`](spearmanrho.md) carries the method option.
