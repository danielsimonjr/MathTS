# siegelTukeyTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-location-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-location-scale.ts)

**Surfaces:** functions export

**Usage**

```ts
siegelTukeyTest(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: SiegelTukeyOptions): StatPValueResult
```

**See Also:** [`alexandergovern`](../a-l/alexandergovern.md) · [`ansari`](../a-l/ansari.md) · [`brunnermunzel`](../a-l/brunnermunzel.md) · [`bwsTest`](../a-l/bwsTest.md) · [`conoverTest`](../a-l/conoverTest.md) · [`fligner`](../a-l/fligner.md) · [`moodScaleTest`](moodScaleTest.md) · [`pageTrendTest`](pageTrendTest.md)
<!-- END GENERATED -->

Siegel-Tukey test of equal scales.

## Details

- `siegelTukeyTest(x, y, opts?)` computes the Siegel-Tukey alternation-rank dispersion statistic of the two pooled samples and reports `{ statistic, pValue }` (`opts` selecting `alternative` and the tie handling).

## Examples

### Basic Examples

```ts
const r = siegelTukeyTest([1, 2, 3], [4, 5, 6]);
[Math.round(r.statistic * 1e12) / 1e12, r.pValue]; // => [10, 1]
```

## See Also

[`moodScaleTest`](moodScaleTest.md) and [`ansari`](../a-l/ansari.md) are the allied scale tests of the file.
