# alexandergovern

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-location-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-location-scale.ts)

**Surfaces:** functions export

**Usage**

```ts
alexandergovern(...samples: (Vec | VectorMatrix)[]): StatPValueResult
```

**See Also:** [`ansari`](ansari.md) · [`brunnermunzel`](brunnermunzel.md) · [`bwsTest`](bwsTest.md) · [`conoverTest`](conoverTest.md) · [`fligner`](../f-q/fligner.md) · [`moodScaleTest`](../f-q/moodScaleTest.md) · [`pageTrendTest`](../f-q/pageTrendTest.md) · [`ranksums`](../r-w/ranksums.md)
<!-- END GENERATED -->

Alexander-Govern test of equal means across samples.

## Details

- `alexandergovern(...samples)` is the normal-scores alternative to the one-way ANOVA F for unequal variances: each sample's normal-score mean contributes its standardized term to the sum-squared statistic, read against chi-squared`(k - 1)`.
- The result is `{ statistic, pValue }`; at least two non-empty samples are required.

## Examples

### Basic Examples

```ts
const r = alexandergovern([1, 2, 3], [4, 5, 6]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [4.801213913409, 0.028439691681]
```

## See Also

[`kruskalWallis`](../f-q/kruskalWallis.md) is the rank-based alternative.
