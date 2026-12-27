# kendalltau

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-tests.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
kendalltau(x: Vec | VectorMatrix, y: Vec | VectorMatrix): CorrelationTestResult
```

**See Also:** [`kendallTauTest`](kendallTauTest.md) · [`linregress`](linregress.md) · [`pearsonr`](../p-x/pearsonr.md) · [`spearmanr`](../p-x/spearmanr.md)
<!-- END GENERATED -->

Kendall's tau-b test with the SciPy auto p-value rule.

## Details

- `kendalltau(x, y)` returns the tie-adjusted rank `coefficient` and a two-sided `pValue` for independence. The test uses exact enumeration for up to 33 observations without ties and a normal approximation otherwise.

## Examples

### Basic Examples

```ts
kendalltau([1, 2, 3, 4, 5], [2, 4, 5, 8, 10]); // => { coefficient: 1, pValue: 0.016666666666666666 }
```

### Possible Issues

Tying the first two observations in only one sample reduces tau-b even though no pair reverses order.

```ts
kendalltau([1, 1, 2], [1, 2, 3]).coefficient; // => 0.8164965809277261
```

## See Also

[`parallelKendallTau`](../../parallel-summaries/i-p/parallelKendallTau.md) is the async sibling; [`kendltau`](kendltau.md) is the variant form.
