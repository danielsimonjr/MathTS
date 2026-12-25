# logRankTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/resampling-and-meta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/resampling-and-meta.ts)

**Surfaces:** functions export

**Usage**

```ts
logRankTest(groups: readonly SurvivalGroup[], opts?: LogRankOptions): LogRankResult
```

**See Also:** [`combinePvalues`](../a-e/combinePvalues.md) · [`dunnett`](../a-e/dunnett.md) · [`goodnessOfFit`](goodnessOfFit.md) · [`statisticalPower`](../r-w/statisticalPower.md) · [`varianceEquivalenceTest`](../r-w/varianceEquivalenceTest.md) · [`verifyTestAssumptions`](../r-w/verifyTestAssumptions.md)
<!-- END GENERATED -->

Multi-group Mantel-Haenszel log-rank test for survival data.

## Details

- `logRankTest(groups, opts?)` takes survival groups of `{ times, events }` (right-censoring marks an event as `0`) and computes the Mantel-Haenszel chi-squared statistic over the pooled event times.
- `opts.weights` selects the weighting scheme: `'logrank'` (default), `'wilcoxon'`, `'tarone-ware'` or `'peto'`.
- The result is `{ statistic, pValue, degreesOfFreedom, observed, expected }` with the per-group observed/expected event counts.

## Examples

### Basic Examples

```ts
const r = logRankTest([
  { times: [1, 2, 3], events: [1, 1, 0] },
  { times: [2, 4, 6], events: [1, 0, 1] },
]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [0.803278688525, 0.370114899917]
```

## See Also

[`combinePvalues`](../a-e/combinePvalues.md) pools p-values rather than event times.
