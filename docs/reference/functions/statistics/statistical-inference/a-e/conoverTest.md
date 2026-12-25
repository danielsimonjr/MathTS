# conoverTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-location-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-location-scale.ts)

**Surfaces:** functions export

**Usage**

```ts
conoverTest(groupsInput: NativeMatrixInput<readonly Vec[]>): ConoverTestResult
```

**See Also:** [`alexandergovern`](alexandergovern.md) · [`ansari`](ansari.md) · [`brunnermunzel`](brunnermunzel.md) · [`bwsTest`](bwsTest.md) · [`fligner`](../f-q/fligner.md) · [`moodScaleTest`](../f-q/moodScaleTest.md) · [`pageTrendTest`](../f-q/pageTrendTest.md) · [`ranksums`](../r-w/ranksums.md)
<!-- END GENERATED -->

Conover test of equal variances across groups.

## Details

- `conoverTest(groupsInput)` squares-then-ranks each observation across the groups and runs the rank ANOVA, reporting `{ statistic, pValue, degreesOfFreedom }` for `groups` (rows). The result holds the per-group summaries as well.

## Examples

### Basic Examples

```ts
const r = conoverTest([
  [1, 2, 3],
  [4, 5, 6],
]);
[Math.round(r.statistic * 1e12) / 1e12, r.degreesOfFreedom]; // => [0, 1]
```

## See Also

[`fligner`](../f-q/fligner.md) is the allied rank-scale test.
