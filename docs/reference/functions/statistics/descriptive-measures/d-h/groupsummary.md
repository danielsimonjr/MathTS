# groupsummary

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/group-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/group-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
groupsummary(data: NumericVec, groups: readonly unknown[] | Float64Array | readonly (readonly unknown[] | Float64Array)[], method?: GroupSummaryMethod | readonly GroupSummaryMethod[] | ((vals: number[]) => number), opts?: GroupSummaryOptions): GroupSummaryResult
```

**See Also:** [`accumarray`](../_-c/accumarray.md) · [`discretize`](discretize.md) · [`findgroups`](findgroups.md) · [`groupcounts`](groupcounts.md) · [`groupfilter`](groupfilter.md) · [`grouptransform`](grouptransform.md) · [`normalize`](../m-o/normalize.md) · [`splitapply`](../s/splitapply.md)
<!-- END GENERATED -->

Per-group summary statistics of a numeric vector by grouping key (`groupsummary` parity).

## Details

- Returns `{ groups, counts, values, results }`; `values` repeats the first method's array and `results` keys every requested method.
- The method is a name (`'mean'`, `'sum'`, `'min'`, `'max'`, `'range'`, `'median'`, `'mode'`, `'var'`, `'std'`, `'nnz'`, `'nummissing'`, `'numunique'`, `'count'`, `'all'`), an array of names, or a custom reducer.
- `{ omitNaN: true }` (default) skips NaN values inside each group; `{ includeMissing: true }` groups missing keys.

## Examples

### Basic Examples

```ts
const s = groupsummary([1, 2, 3, 4], ['a', 'a', 'b', 'b'], ['count', 'max']);
s.results.count; // => [2, 2]
s.results.max; // => [2, 4]
groupsummary([1, 2, 3, 4], ['a', 'a', 'b', 'b'], 'mean').values; // => [1.5, 3.5]
```

## See Also

[`grpstats`](grpstats.md) is the MATLAB-statistics twin of the same reduce.
