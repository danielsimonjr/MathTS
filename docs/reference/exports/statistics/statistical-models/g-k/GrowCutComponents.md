# GrowCutComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
GrowCutComponents(image: readonly (readonly number[])[], seeds: readonly (readonly number[])[], opts?: GrowCutOptions): number[][]
```

**See Also:** [`CoordinateBoundingBox`](../a-c/CoordinateBoundingBox.md) · [`CoordinateBounds`](../a-c/CoordinateBounds.md) · [`CountDistinct`](../a-c/CountDistinct.md) · [`CountDistinctBy`](../a-c/CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md) · [`MinimalBy`](../m-o/MinimalBy.md)
<!-- END GENERATED -->

GrowCut region segmentation of a grid.

## Details

- `GrowCutComponents(image, seeds, opts?)` labels every cell of the numeric grid `image` by the seed's label it is reached from in the competitive GrowCut expansion (the two seed grids are one per label, 0 = no seed; `opts` follows `GrowCutOptions` for the strength weights), returning a label grid of the same shape.

## Examples

### Basic Examples

```ts
GrowCutComponents(
  [
    [0, 0],
    [0, 0],
  ],
  [
    [0, 0],
    [1, 1],
  ]
); // => [[1, 1], [1, 1]]
```

## See Also

[`ComponentMeasurements`](../a-c/ComponentMeasurements.md) measures the plain connected components.
