# CountDistinct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
CountDistinct<T>(list: readonly T[] | Float64Array): number
```

**See Also:** [`CoordinateBoundingBox`](CoordinateBoundingBox.md) · [`CoordinateBounds`](CoordinateBounds.md) · [`CountDistinctBy`](CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md) · [`MinimalBy`](../m-o/MinimalBy.md)
<!-- END GENERATED -->

Number of distinct elements of a list.

## Details

- `CountDistinct(list)` counts the distinct values of the list or typed array, by exact same-key equivalence (numbers by value, strings and objects by identity).

## Examples

### Basic Examples

```ts
CountDistinct([1, 2, 2, 3]); // => 3
```

## See Also

[`CountDistinctBy`](CountDistinctBy.md) counts under a projection.
