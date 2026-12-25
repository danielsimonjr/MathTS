# MinimalBy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
MinimalBy<T>(list: readonly T[], fn: (item: T, index: number) => unknown, n?: number): T[]
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](MaximalBy.md)
<!-- END GENERATED -->

Elements with the smallest projected values.

## Details

- `MinimalBy(list, fn, n?)` returns the elements whose projection `fn(item, index)` reaches the minimum; `n` bounds the result length after stable ordering.

## Examples

### Basic Examples

```ts
MinimalBy(['abc', 'de', 'f'], (s) => s.length); // => ['f']
```

## See Also

[`MaximalBy`](MaximalBy.md) and [`TakeLargest`](../t-x/TakeLargest.md) are the opposite-end selectors.
