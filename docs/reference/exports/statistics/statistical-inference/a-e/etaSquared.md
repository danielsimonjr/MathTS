# etaSquared

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/effect-sizes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/effect-sizes.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
etaSquared(groups: readonly Vec[] | VectorMatrix): number
```

**See Also:** [`cohensD`](cohensD.md) · [`glassDelta`](../f-q/glassDelta.md) · [`hedgesG`](../f-q/hedgesG.md) · [`rankBiserial`](../r-w/rankBiserial.md)
<!-- END GENERATED -->

Eta-squared of a group design: `SS_between / SS_total`.

## Details

- `etaSquared(groups)` takes one array per group (or a matrix whose columns are the groups) and returns the between-group sum of squares over the total sum of squares around the grand mean.
- A variance outside the safe window scales every group by one exact power of 2 before the sums; ordinary data keeps its plain path.

## Examples

### Basic Examples

```ts
etaSquared([
  [1, 2, 3],
  [7, 8, 9],
]); // => 0.9310344827586207
```

## See Also

[`cohensD`](cohensD.md) compares two groups pairwise; [`moodMedianTest`](../f-q/moodMedianTest.md) tests several groups without normality.
