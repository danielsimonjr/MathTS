# skeletonTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/skeleton-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/skeleton-components.ts)

**Surfaces:** functions export

**Usage**

```ts
skeletonTransform(image: Image2D): Image2D
```

**See Also:** [`inverseDistanceTransform`](../i-5/inverseDistanceTransform.md) · [`morphologicalBranchPoints`](../m/morphologicalBranchPoints.md) · [`morphologicalComponents`](../m/morphologicalComponents.md) · [`morphologicalEulerNumber`](../m/morphologicalEulerNumber.md) · [`morphologicalPerimeter`](../m/morphologicalPerimeter.md) · [`pruning`](../n-q/pruning.md) · [`selectComponents`](selectComponents.md) · [`thinning`](thinning.md)
<!-- END GENERATED -->

Skeleton with distance values (Wolfram `SkeletonTransform`).

## Details

- `skeletonTransform(image)` computes the Euclidean distance transform of the binary input, then keeps the medial-axis pixels: each output pixel is the distance value where the skeleton passes and 0 elsewhere.
- A fully-set image (no background) throws, since the distance transform is undefined.

## Examples

### Basic Examples

A small L-shape skeleton keeps the centre of the 2x2 corner with distance sqrt(2).

```ts
skeletonTransform([
  [0, 1, 0],
  [1, 1, 1],
]); // => [[0,1,0],[1,1.4142135623730951,1]]
```

## See Also

[`thinning`](thinning.md) gives the binary skeleton, and [`distanceTransformEdt`](../d-e/distanceTransformEdt.md) exposes the full distance map.
