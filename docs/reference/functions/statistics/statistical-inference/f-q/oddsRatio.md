# oddsRatio

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/contingency-tables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/contingency-tables.ts)

**Surfaces:** functions export

**Usage**

```ts
oddsRatio(tableInput: NativeMatrixInput<readonly (readonly number[])[]>, opts?: OddsRatioOptions): OddsRatioResult
```

**See Also:** [`contingencyAssociation`](../a-e/contingencyAssociation.md) · [`contingencyMargins`](../a-e/contingencyMargins.md) · [`crosstab`](../a-e/crosstab.md) · [`expectedFreq`](../a-e/expectedFreq.md) · [`relativeRisk`](../r-w/relativeRisk.md)
<!-- END GENERATED -->

Odds ratio of a 2x2 contingency table, with a confidence interval.

## Details

- `oddsRatio(table, opts?)` matches `scipy.stats.contingency.odds_ratio` on the 2x2 table `[[a, b], [c, d]]`.
- `opts.kind` is `'conditional'` (default): the conditional maximum-likelihood estimate that solves `E[X | omega] = a` under Fisher's noncentral hypergeometric law (log-sum-exp stabilized), or `'sample'`: the plain `ad / bc` with the Woolf asymptotic log-normal interval.
- The result is `{ statistic, confidenceInterval }`; `confidenceInterval(confidenceLevel?, alternative?)` returns `{ low, high }` (exact conditional interval for `'conditional'`, Woolf for `'sample'`).

## Examples

### Basic Examples

```ts
const r = oddsRatio(
  [
    [8, 2],
    [1, 5],
  ],
  { kind: 'sample' }
);
[r.statistic, r.confidenceInterval().low, r.confidenceInterval().high];
// => [20, 1.4161851393939535, 282.4489460263487]
```

## See Also

[`relativeRisk`](../r-w/relativeRisk.md) is the cohort-risk counterpart.
