# fligner

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-location-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-location-scale.ts)

**Surfaces:** functions export

**Usage**

```ts
fligner(groupsInput: NativeMatrixInput<readonly Vec[]>, opts?: FlignerOptions): StatPValueResult
```

**See Also:** [`alexandergovern`](../a-e/alexandergovern.md) · [`ansari`](../a-e/ansari.md) · [`brunnermunzel`](../a-e/brunnermunzel.md) · [`bwsTest`](../a-e/bwsTest.md) · [`conoverTest`](../a-e/conoverTest.md) · [`moodScaleTest`](moodScaleTest.md) · [`pageTrendTest`](pageTrendTest.md) · [`ranksums`](../r-w/ranksums.md)
<!-- END GENERATED -->

Fligner-Killeen test of equal variances across groups.

## Details

- `fligner(groupsInput, opts?)` ranks the absolute centered values across the groups and runs the rank ANOVA on them (`opts.center` selects the centering, median default), reporting `{ statistic, pValue }`.

## Examples

### Basic Examples

```ts
const r = fligner([
  [1, 2, 3],
  [4, 5, 6],
]);
[Math.round(r.statistic * 1e12) / 1e12, r.pValue]; // => [0, 1]
```

## See Also

[`conoverTest`](../a-e/conoverTest.md) uses squared ranks instead of centered absolutes.
