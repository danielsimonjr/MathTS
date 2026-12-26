# RankedMax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`statistics/src/descriptive-measures/ranked-extremes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/ranked-extremes.ts)

**Surfaces:** functions export

**Usage**

```ts
RankedMax(list: readonly number[] | Float64Array, n: number): number
```

**See Also:** [`RankedMin`](RankedMin.md)
<!-- END GENERATED -->

The n-th largest element of a list (Wolfram `RankedMax`).

## Details

- `n` is the rank, from `1` (the maximum) to the length. A negative `n` gives the `|n|`-th smallest element, so the two signs swap the two ends of the list.
- The list must hold only numbers and be an array or a `Float64Array`; a NaN throws, and zero or a rank with magnitude above the list length throws a `RangeError`.
- The selection is linear-time selection over a copy of the list, not a full sort.

## Examples

### Basic Examples

```ts
RankedMax([3, 1, 4, 1, 5], 2); // => 4
RankedMax([3, 1, 4, 1, 5], 1); // => 5
RankedMax([3, 1, 4, 1, 5], -1); // => 1
```

### Properties and Relations

Each copy of a repeated value occupies a rank. Negating the rank in the companion function selects the same observation.

```ts
const scores = [9, 9, 4];
RankedMax(scores, 2); // => 9
RankedMin(scores, -2); // => 9
```

## See Also

[`RankedMin`](RankedMin.md) reads the same list from the small end.
