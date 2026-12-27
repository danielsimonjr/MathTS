# cohensD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/effect-sizes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/effect-sizes.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cohensD(a: Vec, b: Vec): number
```

**See Also:** [`etaSquared`](etaSquared.md) · [`glassDelta`](../f-q/glassDelta.md) · [`hedgesG`](../f-q/hedgesG.md) · [`rankBiserial`](../r-w/rankBiserial.md)
<!-- END GENERATED -->

Cohen’s d measures the difference in sample means in units of the pooled standard deviation.

## Details

- `cohensD(a, b)` returns `(mean(a) - mean(b)) / sd_pooled` with the pooled variance `((n1-1) var(a) + (n2-1) var(b)) / (n1 + n2 - 2)` (ddof 1 for each sample).
- Each sample needs at least 2 values; fewer throws a `RangeError`.
- When a variance leaves the safe window the samples are divided by one exact power of 2 first, so squares of deviations neither overflow nor lose digits; ordinary data keeps its plain path bit for bit.
- `NaN` in a sample propagates through the means and the variance.

## Examples

### Basic Examples

```ts
cohensD([1, 2, 3, 4], [3, 4, 5, 6]); // => -1.5491933384829668
cohensD([10, 12, 14], [10, 12, 14]); // => 0
```

### Properties and Relations

Changing both groups from hours to minutes leaves the effect size unchanged. Reversing the order of the groups changes its sign.

```ts
const a = [1, 2, 3];
const b = [2, 3, 4];
cohensD(a, b); // => -1
cohensD(
  a.map((t) => 60 * t),
  b.map((t) => 60 * t)
); // => -1
cohensD(b, a); // => 1
```

## See Also

[`hedgesG`](../f-q/hedgesG.md) applies the small-sample correction; [`glassDelta`](../f-q/glassDelta.md) standardizes with the control's standard deviation alone; [`rankBiserial`](../r-w/rankBiserial.md) is the rank-based effect size.
