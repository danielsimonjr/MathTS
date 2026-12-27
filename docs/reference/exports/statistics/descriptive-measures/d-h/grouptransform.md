# grouptransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/group-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/group-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
grouptransform(data: NumericVec, groups: readonly unknown[] | Float64Array | readonly (readonly unknown[] | Float64Array)[], method: GroupTransformMethod | ((groupVals: number[]) => number | number[])): number[]
```

**See Also:** [`accumarray`](../_-c/accumarray.md) · [`discretize`](discretize.md) · [`findgroups`](findgroups.md) · [`groupcounts`](groupcounts.md) · [`groupfilter`](groupfilter.md) · [`groupsummary`](groupsummary.md) · [`normalize`](../m-o/normalize.md) · [`splitapply`](../s/splitapply.md)
<!-- END GENERATED -->

Replace each element with its group's transform (`grouptransform` parity).

## Details

- Returns an array of the input shape; each group's slice is transformed independently.
- The method is a name — `'zscore'`, `'norm'`, `'meancenter'`, `'rescale'`, `'meanfill'`, `'medianfill'`, `'linearfill'`, or a reduce broadcast (`'mean'`, `'median'`, `'sum'`, `'min'`, `'max'`, `'std'`, `'var'`, `'count'`) — or a function returning a scalar or a group-length array.
- Fill and reduce methods omit NaN values inside the group.

## Examples

### Basic Examples

```ts
grouptransform([1, 2, 3, 4], ['a', 'a', 'b', 'b'], 'meancenter'); // => [-0.5, 0.5, -0.5, 0.5]
grouptransform([1, 2, NaN, 4], ['a', 'a', 'b', 'b'], 'meanfill'); // => [1, 2, 4, 4]
```

## See Also

[`normalize`](../m-o/normalize.md) normalizes whole arrays.
