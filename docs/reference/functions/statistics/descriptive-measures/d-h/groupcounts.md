# groupcounts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/group-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/group-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
groupcounts(groups: readonly unknown[] | Float64Array | readonly (readonly unknown[] | Float64Array)[], opts?: GroupCountsOptions): GroupCountsResult
```

**See Also:** [`accumarray`](../_-c/accumarray.md) · [`discretize`](discretize.md) · [`findgroups`](findgroups.md) · [`groupfilter`](groupfilter.md) · [`groupsummary`](groupsummary.md) · [`grouptransform`](grouptransform.md) · [`normalize`](../m-o/normalize.md) · [`splitapply`](../s/splitapply.md)
<!-- END GENERATED -->

Occurrences and percentages of each unique group (`groupcounts` parity).

## Details

- Returns `{ groups, counts, percent }`; missing values form their own group by default (`{ includeMissing: false }` drops them).
- A grouping array of arrays groups by tuple keys.
- `{ bins }` or `{ binMethod }` bins a single numeric grouping vector before counting.

## Examples

### Basic Examples

```ts
const c = groupcounts(['a', 'b', 'a', 'a']);
c.counts; // => [3, 1]
c.percent; // => [75, 25]
```

## See Also

[`groupsummary`](groupsummary.md) reduces data per group.
