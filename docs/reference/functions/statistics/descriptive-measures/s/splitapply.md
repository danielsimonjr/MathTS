# splitapply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/group-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/group-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
splitapply<R>(func: (...groupSlices: number[][]) => R, ...args: readonly (NumericVec | readonly number[])[]): R[]
```

**See Also:** [`accumarray`](../a-c/accumarray.md) · [`discretize`](../d-h/discretize.md) · [`findgroups`](../d-h/findgroups.md) · [`groupcounts`](../d-h/groupcounts.md) · [`groupfilter`](../d-h/groupfilter.md) · [`groupsummary`](../d-h/groupsummary.md) · [`grouptransform`](../d-h/grouptransform.md) · [`normalize`](../m-o/normalize.md)
<!-- END GENERATED -->

Apply a reduction per group to one or more data arrays (`splitapply` parity).

## Details

- Call as `splitapply(func, x, groups)` or `splitapply(func, x1, x2, ..., groups)`; the final argument is the 1-based group vector, such as [`findgroups`](../d-h/findgroups.md) returns.
- Observations with NaN group numbers are ignored; group numbers must be consecutive positive integers `1..K` without gaps, and all arrays equal length.
- `func` receives the group slices of each data array and its return value becomes that group's entry.

## Examples

### Basic Examples

```ts
splitapply((g) => g.length, [10, 20, 30, 40], [1, 2, 1, 2]); // => [2, 2]
```

## See Also

[`findgroups`](../d-h/findgroups.md) builds the group vector.
