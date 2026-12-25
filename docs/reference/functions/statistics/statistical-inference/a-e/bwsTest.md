# bwsTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-location-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-location-scale.ts)

**Surfaces:** functions export

**Usage**

```ts
bwsTest(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: BwsTestOptions): StatPValueResult
```

**See Also:** [`alexandergovern`](alexandergovern.md) · [`ansari`](ansari.md) · [`brunnermunzel`](brunnermunzel.md) · [`conoverTest`](conoverTest.md) · [`fligner`](../f-q/fligner.md) · [`moodScaleTest`](../f-q/moodScaleTest.md) · [`pageTrendTest`](../f-q/pageTrendTest.md) · [`ranksums`](../r-w/ranksums.md)
<!-- END GENERATED -->

Baumgartner-Weiss-Schindler test of equal distributions.

## Details

- `bwsTest(x, y, opts?)` computes the BWS statistic over the integrated rank differences of the two samples and returns `{ statistic, pValue }` (exact via permutation for small samples, or asymptotic per `opts`).

## Examples

### Basic Examples

```ts
const r = bwsTest([1, 2, 3, 4], [5, 6, 7, 8]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [3.7109375, 0.028571428571]
```

## See Also

[`cramerVonMises2Samp`](cramerVonMises2Samp.md) tests a related two-sample statistic.
