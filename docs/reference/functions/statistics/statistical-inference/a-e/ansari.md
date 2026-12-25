# ansari

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-location-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-location-scale.ts)

**Surfaces:** functions export

**Usage**

```ts
ansari(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: AnsariOptions): StatPValueResult
```

**See Also:** [`alexandergovern`](alexandergovern.md) · [`brunnermunzel`](brunnermunzel.md) · [`bwsTest`](bwsTest.md) · [`conoverTest`](conoverTest.md) · [`fligner`](../f-q/fligner.md) · [`moodScaleTest`](../f-q/moodScaleTest.md) · [`pageTrendTest`](../f-q/pageTrendTest.md) · [`ranksums`](../r-w/ranksums.md)
<!-- END GENERATED -->

Ansari-Bradley test of equal scales.

## Details

- `ansari(x, y, opts?)` computes the Ansari-Bradley dispersion statistic over the pooled ranks of the two samples (the two-sided p-value by the exact or asymptotic law per `opts`) and reports `{ statistic, pValue }`.

## Examples

### Basic Examples

```ts
const r = ansari([1, 2, 3], [4, 5, 6]);
[Math.round(r.statistic * 1e12) / 1e12, r.pValue]; // => [6, 1]
```

## See Also

[`moodScaleTest`](../f-q/moodScaleTest.md) is the other two-sample scale test.
