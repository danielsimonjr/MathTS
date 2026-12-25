# pageTrendTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-location-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-location-scale.ts)

**Surfaces:** functions export

**Usage**

```ts
pageTrendTest(dataInput: NativeMatrixInput<readonly (readonly number[])[]>, opts?: PageTrendTestOptions): PageTrendTestResult
```

**See Also:** [`alexandergovern`](../a-l/alexandergovern.md) · [`ansari`](../a-l/ansari.md) · [`brunnermunzel`](../a-l/brunnermunzel.md) · [`bwsTest`](../a-l/bwsTest.md) · [`conoverTest`](../a-l/conoverTest.md) · [`fligner`](../a-l/fligner.md) · [`moodScaleTest`](moodScaleTest.md) · [`ranksums`](ranksums.md)
<!-- END GENERATED -->

Page's trend test for ordered alternatives.

## Details

- `pageTrendTest(dataInput, opts?)` reads the rows of the matrix `dataInput` as treatments and columns as the ordered blocks (or `opts` with the reversed layout) and reports `{ statistic, pValue, method }`: Page's L statistic with its exact or asymptotic (`method`) p-value against the ordering.

## Examples

### Basic Examples

```ts
const r = pageTrendTest([
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [42, 0.00462962963]
```

## See Also

[`kruskalWallis`](../a-l/kruskalWallis.md) ignores the ordering this test uses.
