# CoordinateBounds

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
CoordinateBounds(points: readonly number[] | Float64Array | readonly (readonly number[] | Float64Array)[], padding?: number | readonly number[]): [number, number][]
```

**See Also:** [`CoordinateBoundingBox`](CoordinateBoundingBox.md) · [`CountDistinct`](CountDistinct.md) · [`CountDistinctBy`](CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md) · [`MinimalBy`](../m-o/MinimalBy.md)
<!-- END GENERATED -->

Min-max extents of a point set.

## Details

- `CoordinateBounds(points, padding?)` returns the `[low, high]` pair per axis of the bounding box (a scalar `padding` grows both sides per axis, a per-axis list controls each axis).

## Examples

### Basic Examples

```ts
CoordinateBounds([
  [1, 2],
  [3, 4],
]); // => [[1, 3], [2, 4]]
```

## See Also

[`CoordinateBoundingBox`](CoordinateBoundingBox.md) shifts the extent away from the data.
