# ischange

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/outliers-extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/outliers-extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
ischange(x: NumericVec, method?: ChangeMethod, opts?: IsChangeOptions): boolean[]
ischange(x: readonly (readonly number[])[], method?: ChangeMethod, opts?: IsChangeOptions): boolean[][]
```

**See Also:** [`filloutliers`](../d-h/filloutliers.md) · [`islocalmax`](islocalmax.md) · [`islocalmax2`](islocalmax2.md) · [`islocalmin`](islocalmin.md) · [`islocalmin2`](islocalmin2.md) · [`isoutlier`](isoutlier.md) · [`rmoutliers`](../p-r/rmoutliers.md)
<!-- END GENERATED -->

Locate abrupt changepoints in a series (`ischange` parity).

## Details

- Partitions the input into segments by dynamic programming / PELT, minimizing segment cost plus penalty; `true` marks the start of each new regime and `mask[0]` is always `false`.
- The statistic is `'mean'` (default), `'variance'`, or `'linear'` (slope/intercept regression).
- `{ threshold }` scales the penalty (default `1`; larger gives fewer changepoints) and `{ maxNumChanges }` caps the count exactly; the two are mutually exclusive.
- `{ minDistance }` sets the minimum segment length (default `1` for `'mean'`, `2` otherwise) and `{ dim }` reduces a 2D input.

## Examples

### Basic Examples

```ts
ischange([1, 1, 1, 5, 5, 5]); // => [false, false, false, true, false, false]
```

## See Also

[`islocalmax`](islocalmax.md) marks peaks instead of regime shifts.
