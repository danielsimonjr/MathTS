# combinePvalues

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/resampling-and-meta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/resampling-and-meta.ts)

**Surfaces:** functions export

**Usage**

```ts
combinePvalues(pvalues: Vec | VectorMatrix, opts?: CombinePvaluesOptions): { statistic: number; pValue: number; }
```

**See Also:** [`dunnett`](dunnett.md) · [`goodnessOfFit`](../f-q/goodnessOfFit.md) · [`logRankTest`](../f-q/logRankTest.md) · [`statisticalPower`](../r-w/statisticalPower.md) · [`varianceEquivalenceTest`](../r-w/varianceEquivalenceTest.md) · [`verifyTestAssumptions`](../r-w/verifyTestAssumptions.md)
<!-- END GENERATED -->

Combines independent p-values of a common null hypothesis.

## Details

- `combinePvalues(pvalues, opts?)` matches `scipy.stats.combine_pvalues`; the methods are `'fisher'` (the default), `'pearson'`, `'tippett'`, `'stouffer'` (which accepts `opts.weights` of the same length) and `'mudholkar_george'`.
- The result is `{ statistic, pValue }`; the statistic's meaning follows the method (a chi-squared log-product for Fisher, a normal score for Stouffer, a minimum for Tippett, and so on).

## Examples

### Basic Examples

```ts
const r = combinePvalues([0.01, 0.2, 0.4]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [14.261797660593, 0.026844606315]
```

## See Also

[`dunnett`](dunnett.md) adjusts p-values across comparisons by the multivariate-t instead.
