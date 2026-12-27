# accumarray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/group-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/group-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
accumarray(subs: NumericVec, val: number | NumericVec, sz?: number, fun?: (vals: number[]) => number, fillval?: number): number[]
accumarray(subs: readonly (readonly [number, number])[], val: number | NumericVec, sz?: readonly [number, number], fun?: (vals: number[]) => number, fillval?: number): number[][]
```

**See Also:** [`discretize`](../d-h/discretize.md) · [`findgroups`](../d-h/findgroups.md) · [`groupcounts`](../d-h/groupcounts.md) · [`groupfilter`](../d-h/groupfilter.md) · [`groupsummary`](../d-h/groupsummary.md) · [`grouptransform`](../d-h/grouptransform.md) · [`normalize`](../m-o/normalize.md) · [`splitapply`](../s/splitapply.md)
<!-- END GENERATED -->

Accumulate values into bins by 1-based subscripts (`accumarray` parity).

## Details

- `subs` is a 1-D array of 1-based positive integers, or a 2-D array of `[row, col]` pairs; `sz` fixes the output size (`number` for 1-D, `[rows, cols]` for 2-D).
- Each bin holds `fun` (default sum) over the values that share its subscript; unpopulated cells get `fillval` (default `0`).
- A scalar `val` broadcasts to every subscript, so `accumarray(subs, 1)` counts occurrences.

## Examples

### Basic Examples

```ts
accumarray([1, 2, 1], 1, 3); // => [2, 1, 0]
accumarray(
  [
    [1, 1],
    [1, 2],
    [2, 2],
  ],
  1,
  [2, 2]
); // => [[1, 1], [0, 1]]
```

## See Also

[`histcounts`](../d-h/histcounts.md) bin a value range instead of explicit subscripts.
