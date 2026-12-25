# fligner

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-location-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-location-scale.ts)

**Surfaces:** functions export

**Usage**

```ts
fligner(groupsInput: NativeMatrixInput<readonly Vec[]>, opts?: FlignerOptions): StatPValueResult
```

**See Also:** [`alexandergovern`](alexandergovern.md) · [`ansari`](ansari.md) · [`brunnermunzel`](brunnermunzel.md) · [`bwsTest`](bwsTest.md) · [`conoverTest`](conoverTest.md) · [`moodScaleTest`](../m-w/moodScaleTest.md) · [`pageTrendTest`](../m-w/pageTrendTest.md) · [`ranksums`](../m-w/ranksums.md)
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

[`conoverTest`](conoverTest.md) uses squared ranks instead of centered absolutes.
