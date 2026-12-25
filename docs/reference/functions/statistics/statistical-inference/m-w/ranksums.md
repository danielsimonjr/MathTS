# ranksums

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-location-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-location-scale.ts)

**Surfaces:** functions export

**Usage**

```ts
ranksums(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: RanksumsOptions): StatPValueResult
```

**See Also:** [`alexandergovern`](../a-l/alexandergovern.md) · [`ansari`](../a-l/ansari.md) · [`brunnermunzel`](../a-l/brunnermunzel.md) · [`bwsTest`](../a-l/bwsTest.md) · [`conoverTest`](../a-l/conoverTest.md) · [`fligner`](../a-l/fligner.md) · [`moodScaleTest`](moodScaleTest.md) · [`pageTrendTest`](pageTrendTest.md)
<!-- END GENERATED -->

Rank-sums (Wilcoxon-Mann-Whitney) test of equal distributions.

## Details

- `ranksums(x, y, opts?)` computes the standardized Wilcoxon-Mann-Whitney rank-sum statistic of the two samples and reports `{ statistic, pValue }` for `opts.alternative` (`'two-sided'` default); SciPy `ranksums` parity.

## Examples

### Basic Examples

```ts
const r = ranksums([1, 2, 3], [4, 5, 6]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [-1.963961012124, 0.049534613436]
```

## See Also

[`brunnermunzel`](../a-l/brunnermunzel.md) keeps the tie-aware variance.
