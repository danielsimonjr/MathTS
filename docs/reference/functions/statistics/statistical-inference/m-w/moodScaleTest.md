# moodScaleTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-location-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-location-scale.ts)

**Surfaces:** functions export

**Usage**

```ts
moodScaleTest(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: MoodScaleTestOptions): StatPValueResult
```

**See Also:** [`alexandergovern`](../a-l/alexandergovern.md) · [`ansari`](../a-l/ansari.md) · [`brunnermunzel`](../a-l/brunnermunzel.md) · [`bwsTest`](../a-l/bwsTest.md) · [`conoverTest`](../a-l/conoverTest.md) · [`fligner`](../a-l/fligner.md) · [`pageTrendTest`](pageTrendTest.md) · [`ranksums`](ranksums.md)
<!-- END GENERATED -->

Mood test of equal scales.

## Details

- `moodScaleTest(x, y, opts?)` computes Mood's two-sample dispersion statistic (squared ranks about the pooled median, with `opts` selecting `method` and `alternative`), reporting `{ statistic, pValue }`.

## Examples

### Basic Examples

```ts
const r = moodScaleTest([1, 2, 3], [4, 5, 6]);
[Math.round(r.statistic * 1e12) / 1e12, r.pValue]; // => [0, 1]
```

## See Also

[`ansari`](../a-l/ansari.md) is the allied scale test.
