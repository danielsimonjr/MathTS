# CountDistinctBy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
CountDistinctBy<T>(list: readonly T[], fn: (item: T, index: number) => unknown): number
```

**See Also:** [`CoordinateBoundingBox`](CoordinateBoundingBox.md) · [`CoordinateBounds`](CoordinateBounds.md) · [`CountDistinct`](CountDistinct.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md) · [`MinimalBy`](../m-o/MinimalBy.md)
<!-- END GENERATED -->

Number of distinct elements under a projection.

## Details

- `CountDistinctBy(list, fn)` counts the distinct values of `fn(item, index)` over the list.

## Examples

### Basic Examples

```ts
CountDistinctBy(['a', 'ab', 'b'], (s) => s.length); // => 2
```

## See Also

[`CountDistinct`](CountDistinct.md) compares the elements themselves.
