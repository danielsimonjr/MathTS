# TakeLargest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
TakeLargest<T = number>(list: readonly T[] | ArrayLike<T>, n: number, opts?: TakeLargestOptions<T>): T[]
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md)
<!-- END GENERATED -->

Largest `n` elements of a list.

## Details

- `TakeLargest(list, n, opts?)` returns the `n` elements in descending order (the natural order of the values, or the projection and comparator of `TakeLargestOptions`); `n = 0` yields an empty list and `n` above the length the sorted list.

## Examples

### Basic Examples

```ts
TakeLargest([1, 5, 3], 2); // => [5, 3]
```

## See Also

[`MaximalBy`](../m-o/MaximalBy.md) selects by a projection rather than a count.
