# morphologicalPerimeter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/skeleton-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/skeleton-components.ts)

**Surfaces:** functions export

**Usage**

```ts
morphologicalPerimeter(image: Image2D, threshold?: number, options: CornerNeighborsOptions = {}): Image2D
```

**See Also:** [`inverseDistanceTransform`](../i-5/inverseDistanceTransform.md) · [`morphologicalBranchPoints`](morphologicalBranchPoints.md) · [`morphologicalComponents`](morphologicalComponents.md) · [`morphologicalEulerNumber`](morphologicalEulerNumber.md) · [`pruning`](../n-q/pruning.md) · [`selectComponents`](../s-v/selectComponents.md) · [`skeletonTransform`](../s-v/skeletonTransform.md) · [`thinning`](../s-v/thinning.md)
<!-- END GENERATED -->

Perimeter pixels of a thresholded image (Wolfram `MorphologicalPerimeter`).

## Details

- `morphologicalPerimeter(image, threshold?, options?)` marks every foreground pixel with at least one background neighbor under 8-connectivity (default) or 4-connectivity (`cornerNeighbors: false`).
- The output is binary `0`/`1` with the image shape.

## Examples

### Basic Examples

A full 3x3 block marks 8 boundary pixels (the centre stays interior).

```ts
morphologicalPerimeter([
  [1, 1, 1],
  [1, 1, 1],
  [1, 1, 1],
])
  .flat(Infinity)
  .reduce(function (a, b) {
    return a + b;
  }, 0); // => 8
```

## See Also

[`morphologicalEulerNumber`](morphologicalEulerNumber.md) counts parts and holes, and [`bwperim`](../b-1/bwperim.md) is the MATLAB form.
