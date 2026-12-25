# morphologicalEulerNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/skeleton-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/skeleton-components.ts)

**Surfaces:** functions export

**Usage**

```ts
morphologicalEulerNumber(image: Image2D, threshold?: number, options: CornerNeighborsOptions = {}): number
```

**See Also:** [`inverseDistanceTransform`](../i-5/inverseDistanceTransform.md) · [`morphologicalBranchPoints`](morphologicalBranchPoints.md) · [`morphologicalComponents`](morphologicalComponents.md) · [`morphologicalPerimeter`](morphologicalPerimeter.md) · [`pruning`](../n-q/pruning.md) · [`selectComponents`](../s-v/selectComponents.md) · [`skeletonTransform`](../s-v/skeletonTransform.md) · [`thinning`](../s-v/thinning.md)
<!-- END GENERATED -->

Euler number of a binary image (Wolfram `MorphologicalEulerNumber`).

## Details

- `morphologicalEulerNumber(image, threshold?, options?)` computes `components - holes` of the thresholded foreground (the Euler characteristic); the default uses 8-connected analysis.
- `options.cornerNeighbors: false` reads the 4-connected version instead.

## Examples

### Basic Examples

Two diagonal pixels merge into one component (8-connected), so the number is 1.

```ts
morphologicalEulerNumber([
  [1, 0],
  [0, 1],
]); // => 1
```

A ring is one component with one hole.

```ts
morphologicalEulerNumber([
  [1, 1, 1],
  [1, 0, 1],
  [1, 1, 1],
]); // => 0
```

## See Also

[`morphologicalPerimeter`](morphologicalPerimeter.md) reads the outline, and [`morphologicalComponents`](morphologicalComponents.md) counts the parts.
