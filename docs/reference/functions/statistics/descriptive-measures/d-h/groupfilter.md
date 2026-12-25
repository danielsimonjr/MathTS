# groupfilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/group-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/group-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
groupfilter(data: NumericVec, groups: readonly unknown[] | Float64Array | readonly (readonly unknown[] | Float64Array)[], predicate: (groupVals: number[]) => boolean | boolean[]): number[]
```

**See Also:** [`accumarray`](../_-c/accumarray.md) · [`discretize`](discretize.md) · [`findgroups`](findgroups.md) · [`groupcounts`](groupcounts.md) · [`groupsummary`](groupsummary.md) · [`grouptransform`](grouptransform.md) · [`normalize`](../m-o/normalize.md) · [`splitapply`](../s/splitapply.md)
<!-- END GENERATED -->

Keep the elements of groups that satisfy a group-level predicate (`groupfilter` parity).

## Details

- `predicate` receives each group's values: a `boolean` result keeps or drops the whole group, a `boolean[]` of the group length keeps members individually.
- Surviving elements keep their original relative order.
- Data and groups must have equal length.

## Examples

### Basic Examples

```ts
groupfilter([1, 2, 3, 4], ['a', 'a', 'b', 'b'], (g) => g[0] < 3); // => [1, 2]
```

## See Also

[`grouptransform`](grouptransform.md) transforms per group, [`splitapply`](../s/splitapply.md) reduces per group.
