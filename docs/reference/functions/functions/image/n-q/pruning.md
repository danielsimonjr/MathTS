# pruning

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/skeleton-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/skeleton-components.ts)

**Surfaces:** functions export

**Usage**

```ts
pruning(image: Image2D, n: number = Infinity): Image2D
```

**See Also:** [`inverseDistanceTransform`](../i-5/inverseDistanceTransform.md) · [`morphologicalBranchPoints`](../m/morphologicalBranchPoints.md) · [`morphologicalComponents`](../m/morphologicalComponents.md) · [`morphologicalEulerNumber`](../m/morphologicalEulerNumber.md) · [`morphologicalPerimeter`](../m/morphologicalPerimeter.md) · [`selectComponents`](../s-v/selectComponents.md) · [`skeletonTransform`](../s-v/skeletonTransform.md) · [`thinning`](../s-v/thinning.md)
<!-- END GENERATED -->

Removes the spurs of a skeleton (Wolfram `Pruning`).

## Details

- `pruning(image, n?)` repeatedly deletes pixels at spur endpoints (line-end pixels with `crossingNumber` 1 and at most 4 active window cells), walking each branch to its junction before deleting (default `n = Infinity`: full pruning).
- `n` bounds the number of passes.

## Examples

### Basic Examples

A short diagonal spur on a line stays, because the endpoint rule caps how far a branch walk may go.

```ts
pruning([
  [0, 0, 0],
  [1, 1, 1],
  [0, 0, 1],
]); // => [[0,0,0],[1,1,1],[0,0,1]]
```

## See Also

[`thinning`](../s-v/thinning.md) makes the skeleton, and [`morphologicalBranchPoints`](../m/morphologicalBranchPoints.md) marks the junctions.
