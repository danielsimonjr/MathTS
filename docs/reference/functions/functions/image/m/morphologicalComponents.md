# morphologicalComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/skeleton-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/skeleton-components.ts)

**Surfaces:** functions export

**Usage**

```ts
morphologicalComponents(image: Image2D, threshold?: number, options: MorphologicalComponentsOptions = {}): Image2D
```

**See Also:** [`inverseDistanceTransform`](../i-5/inverseDistanceTransform.md) · [`morphologicalBranchPoints`](morphologicalBranchPoints.md) · [`morphologicalEulerNumber`](morphologicalEulerNumber.md) · [`morphologicalPerimeter`](morphologicalPerimeter.md) · [`pruning`](../n-q/pruning.md) · [`selectComponents`](../s-v/selectComponents.md) · [`skeletonTransform`](../s-v/skeletonTransform.md) · [`thinning`](../s-v/thinning.md)
<!-- END GENERATED -->

Labels the connected components of a binary image (Wolfram `MorphologicalComponents`).

## Details

- `morphologicalComponents(image, threshold?, options?)` binarizes at `threshold` and numbers each connected component `1..n` in row-major discovery order; the default method is `'connected'` (8-connected).
- `options.method` also accepts `'convexHull'` and `'boundingBox'` (each component replaced by its filled hull/box), and `options.cornerNeighbors` (default true) picks the 4- or 8-connected walk.

## Examples

### Basic Examples

Four corners become four numbered components.

```ts
morphologicalComponents([
  [1, 0, 1],
  [0, 0, 0],
  [1, 0, 1],
]); // => [[1,0,2],[0,0,0],[3,0,4]]
```

## See Also

[`selectComponents`](../s-v/selectComponents.md) filters components, and [`imageForestingComponents`](../i-2/imageForestingComponents.md) is the gradient-graph variant.
