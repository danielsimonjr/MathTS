# MaximalBy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
MaximalBy<T>(list: readonly T[], fn: (item: T, index: number) => unknown, n?: number): T[]
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MinimalBy`](MinimalBy.md)
<!-- END GENERATED -->

Elements with the largest projected values.

## Details

- `MaximalBy(list, fn, n?)` returns the elements whose projection `fn(item, index)` reaches the maximum; `n` bounds the result length after stable ordering.

## Examples

### Basic Examples

```ts
MaximalBy(['abc', 'de', 'f'], (s) => s.length); // => ['abc']
```

## See Also

[`MinimalBy`](MinimalBy.md) and [`TakeLargest`](../t-x/TakeLargest.md) are the opposite-end selectors.
