# inverseDistanceTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/skeleton-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/skeleton-components.ts)

**Surfaces:** functions export

**Usage**

```ts
inverseDistanceTransform(distances: Image2D): Image2D
```

**See Also:** [`morphologicalBranchPoints`](../m/morphologicalBranchPoints.md) · [`morphologicalComponents`](../m/morphologicalComponents.md) · [`morphologicalEulerNumber`](../m/morphologicalEulerNumber.md) · [`morphologicalPerimeter`](../m/morphologicalPerimeter.md) · [`pruning`](../n-q/pruning.md) · [`selectComponents`](../s-v/selectComponents.md) · [`skeletonTransform`](../s-v/skeletonTransform.md) · [`thinning`](../s-v/thinning.md)
<!-- END GENERATED -->

Rebuilds a binary image from distance values (Wolfram `InverseDistanceTransform`).

## Details

- `inverseDistanceTransform(distances)` writes 1 in every pixel within Euclidean distance `value` of each nonzero cell of the input distance array, giving the union of the disks.
- Negative distances throw; a zero cell contributes nothing.

## Examples

### Basic Examples

Distance 1 everywhere rebuilds the block.

```ts
inverseDistanceTransform([
  [1, 1],
  [1, 1],
]); // => [[1,1],[1,1]]
```

## See Also

[`skeletonTransform`](../s-v/skeletonTransform.md) is the encoding side, and [`distanceTransformEdt`](../d-e/distanceTransformEdt.md) produces distance maps.
