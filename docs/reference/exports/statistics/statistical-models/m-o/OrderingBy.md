# OrderingBy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
OrderingBy<T>(list: readonly T[], fn: (item: T, index: number) => unknown, opts?: OrderingByOptions): number[]
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](MaximalBy.md)
<!-- END GENERATED -->

Indices that sort a list by its projections.

## Details

- `OrderingBy(list, fn, opts?)` returns the positions that order the list as `SortBy` would (ascending by default; `opts` follows `OrderingByOptions` with descending and stability settings).

## Examples

### Basic Examples

```ts
OrderingBy(['abc', 'de', 'f'], (s) => s.length); // => [2, 1, 0]
```

## See Also

[`SortBy`](../s/SortBy.md) returns the sorted elements instead of the positions.
