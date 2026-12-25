# brunnermunzel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-location-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-location-scale.ts)

**Surfaces:** functions export

**Usage**

```ts
brunnermunzel(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: BrunnerMunzelOptions): StatPValueResult
```

**See Also:** [`alexandergovern`](alexandergovern.md) · [`ansari`](ansari.md) · [`bwsTest`](bwsTest.md) · [`conoverTest`](conoverTest.md) · [`fligner`](../f-q/fligner.md) · [`moodScaleTest`](../f-q/moodScaleTest.md) · [`pageTrendTest`](../f-q/pageTrendTest.md) · [`ranksums`](../r-w/ranksums.md)
<!-- END GENERATED -->

Brunner-Munzel test of one-sided stochastic dominance.

## Details

- `brunnermunzel(x, y, opts?)` computes the Brunner-Munzel statistic over the mid-ranks of the pooled samples (the standardized `P(X > Y) + 0.5 P(X = Y)`), and reports the t-asymptotic (`opts.distribution` `'t'` default, or `'normal'`) `{ statistic, pValue }` for `opts.alternative` (`'two-sided'` default).

## Examples

### Basic Examples

```ts
const r = brunnermunzel([1, 2, 3, 4], [4, 5, 6, 7]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [10.606601717798, 0.000041359213]
```

## See Also

[`ranksums`](../r-w/ranksums.md) drops the variance correction this test keeps.
