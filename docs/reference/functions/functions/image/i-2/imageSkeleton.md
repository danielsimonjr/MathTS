# imageSkeleton

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
imageSkeleton(M: Image2D, threshold?: number): number[][]
```

**See Also:** [`grayClose`](../g/grayClose.md) · [`grayDilate`](../g/grayDilate.md) · [`grayErode`](../g/grayErode.md) · [`grayOpen`](../g/grayOpen.md) · [`imageClose`](../i-1/imageClose.md) · [`imageDilate`](../i-1/imageDilate.md) · [`imageErode`](imageErode.md) · [`imageOpen`](imageOpen.md)
<!-- END GENERATED -->

Skeleton of a binary image (Mathcad `skeleton`).

## Details

- `imageSkeleton(M, threshold?)` binarizes at `threshold` (default 0.5) and runs the Lee-Kashyap-Chu medial-axis thinning to a one-pixel-wide skeleton that keeps its endpoints.

## Examples

### Basic Examples

A one-row line is already a skeleton.

```ts
imageSkeleton([
  [0, 0, 0],
  [1, 1, 1],
  [0, 0, 0],
]); // => [[0,0,0],[1,1,1],[0,0,0]]
```

## See Also

[`imageThin`](../i-3/imageThin.md) uses the Zhang-Suen thinning, and [`bwskel`](../b-2/bwskel.md) is the shared engine.
