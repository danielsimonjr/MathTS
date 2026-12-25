# rankBiserial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/effect-sizes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/effect-sizes.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rankBiserial(a: Vec, b: Vec): number
```

**See Also:** [`cohensD`](../a-e/cohensD.md) · [`etaSquared`](../a-e/etaSquared.md) · [`glassDelta`](../f-q/glassDelta.md) · [`hedgesG`](../f-q/hedgesG.md)
<!-- END GENERATED -->

Rank-biserial correlation of two samples.

## Details

- `rankBiserial(a, b)` counts the pairs `a_i > b_j` (ties count one half) and returns `2*U/(n1*n2) - 1`, which lies in `[-1, 1]`: `+1` when every `a` exceeds every `b`, `-1` in the reverse, `0` for a balanced mixture.
- It is positive when `a` tends to exceed `b`, which is the sign opposite to the two-sample `cohensD` difference convention.
- An empty sample throws a `RangeError`; `NaN` in either sample gives `NaN`.

## Examples

### Basic Examples

```ts
rankBiserial([1, 2], [3, 4]); // => -1
rankBiserial([3, 4], [1, 2]); // => 1
rankBiserial([1, 2], [1, 2]); // => 0
```

## See Also

[`cohensD`](../a-e/cohensD.md) is the mean-based effect size; [`runsTest`](runsTest.md) tests sequence structure; [`wilcoxon`](wilcoxon.md) tests the same pair ordering.
