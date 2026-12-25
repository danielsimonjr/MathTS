# CoordinateBoundingBox

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-wolfram-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
CoordinateBoundingBox(points: readonly number[] | Float64Array | readonly (readonly number[] | Float64Array)[], padding?: number | readonly number[]): [number[], number[]]
```

**See Also:** [`CoordinateBounds`](CoordinateBounds.md) · [`CountDistinct`](CountDistinct.md) · [`CountDistinctBy`](CountDistinctBy.md) · [`FindKClique`](../f/FindKClique.md) · [`GrowCutComponents`](../g-k/GrowCutComponents.md) · [`LongestCommonSubsequence`](../l/LongestCommonSubsequence.md) · [`MaximalBy`](../m-o/MaximalBy.md) · [`MinimalBy`](../m-o/MinimalBy.md)
<!-- END GENERATED -->

Axis-padded bounding box of a point set.

## Details

- `CoordinateBoundingBox(points, padding?)` computes the min-max box over the points (a flat numeric list or a point set) and pads each side by `padding` (a scalar applied to every side, or a per-axis list), returning `[[min...], [max...]]`.

## Examples

### Basic Examples

```ts
CoordinateBoundingBox(
  [
    [1, 2],
    [3, 4],
  ],
  0.5
); // => [[0.5, 1.5], [3.5, 4.5]]
```

## See Also

[`CoordinateBounds`](CoordinateBounds.md) is the unpadded form.
