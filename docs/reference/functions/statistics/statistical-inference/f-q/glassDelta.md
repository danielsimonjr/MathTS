# glassDelta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/effect-sizes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/effect-sizes.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
glassDelta(a: Vec, b: Vec): number
```

**See Also:** [`cohensD`](../a-e/cohensD.md) · [`etaSquared`](../a-e/etaSquared.md) · [`hedgesG`](hedgesG.md) · [`rankBiserial`](../r-w/rankBiserial.md)
<!-- END GENERATED -->

Glass's delta: the mean difference standardized by the second sample's standard deviation alone.

## Details

- `glassDelta(a, b)` returns `(mean(a) - mean(b)) / sd(b)`, so the standardization does not inflate with the size of `a`, which is what a treatment-vs-control comparison wants.
- `a` needs at least 1 value and `b` at least 2; fewer throws a `RangeError`.
- The scale for variance comes from `b` alone: an out-of-window `b` is divided by an exact power of 2, while `a` keeps its plain path.

## Examples

### Basic Examples

```ts
glassDelta([1, 2, 3, 4], [3, 4, 5, 6]); // => -1.5491933384829668
```

## See Also

[`cohensD`](../a-e/cohensD.md) pools the two variances; [`hedgesG`](hedgesG.md) adds the small-sample correction.
