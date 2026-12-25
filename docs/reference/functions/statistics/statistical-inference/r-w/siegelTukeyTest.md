# siegelTukeyTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-location-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-location-scale.ts)

**Surfaces:** functions export

**Usage**

```ts
siegelTukeyTest(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: SiegelTukeyOptions): StatPValueResult
```

**See Also:** [`alexandergovern`](../a-e/alexandergovern.md) · [`ansari`](../a-e/ansari.md) · [`brunnermunzel`](../a-e/brunnermunzel.md) · [`bwsTest`](../a-e/bwsTest.md) · [`conoverTest`](../a-e/conoverTest.md) · [`fligner`](../f-q/fligner.md) · [`moodScaleTest`](../f-q/moodScaleTest.md) · [`pageTrendTest`](../f-q/pageTrendTest.md)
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

[`moodScaleTest`](../f-q/moodScaleTest.md) and [`ansari`](../a-e/ansari.md) are the allied scale tests of the file.
