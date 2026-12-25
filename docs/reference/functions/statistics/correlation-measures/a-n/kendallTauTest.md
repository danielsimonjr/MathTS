# kendallTauTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-tests.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
kendallTauTest(x: Vec | VectorMatrix, y: Vec | VectorMatrix): KendallTauTestResult
```

**See Also:** [`kendalltau`](kendalltau.md) · [`linregress`](linregress.md) · [`pearsonr`](../p-x/pearsonr.md) · [`spearmanr`](../p-x/spearmanr.md)
<!-- END GENERATED -->

Kendall's tau-b test: the tau-b coefficient of two samples with its two-sided p-value.

## Details

- `kendallTauTest(x, y)` delegates to [`kendalltau`](kendalltau.md) and renames the result: `{ tau, pValue }` instead of `{ coefficient, pValue }`, matching the `*Test` result convention of `mannWhitneyTest` and `kolmogorovSmirnovTest`.
- The p-value matches SciPy's `method='auto'` choice: exact enumeration for `n <= 33` without ties, the normal approximation otherwise.
- The inputs are equal-length samples; matrix wrappers give their vector form.
- `NaN` entries give `NaN` for both fields when `n >= 2`.

## Examples

### Basic Examples

```ts
kendallTauTest([1, 2, 3, 4, 5], [1, 2, 3, 4, 5]); // => { tau: 1, pValue: 0.016666666666666666 }
kendallTauTest([1, 4, 2, 5, 3], [2, 1, 4, 3, 5]); // => { tau: 0, pValue: 1 }
```

## See Also

[`kendalltau`](kendalltau.md) is the same computation with the `coefficient` field name; [`spearmanRankTest`](../p-x/spearmanRankTest.md) is the rank-based counterpart; [`pearsonCorrelationTest`](../p-x/pearsonCorrelationTest.md) tests the linear coefficient.
