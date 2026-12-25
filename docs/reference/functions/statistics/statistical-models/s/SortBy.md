# SortBy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
SortBy<T>(list: readonly T[], fnOrFns: ((item: T, index: number) => unknown) | readonly ((item: T, index: number) => unknown)[], comparator?: (a: unknown, b: unknown) => number): T[]
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md)
<!-- END GENERATED -->

Sorts a list by projected keys.

## Details

- `SortBy(list, fnOrFns, comparator?)` orders the list by `fn(item, index)` (or lexicographically over a list of key functions, with a custom `comparator` as the final tie-break), keeping a stable order for equal keys.

## Examples

### Basic Examples

```ts
SortBy(['abc', 'de', 'f'], (s) => s.length); // => ['f', 'de', 'abc']
```

## See Also

[`OrderingBy`](../m-o/OrderingBy.md) returns the positions instead of the elements.
