# imageThin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
imageThin(M: Image2D, threshold?: number): number[][]
```

**See Also:** [`grayClose`](../g/grayClose.md) · [`grayDilate`](../g/grayDilate.md) · [`grayErode`](../g/grayErode.md) · [`grayOpen`](../g/grayOpen.md) · [`imageClose`](../i-1/imageClose.md) · [`imageDilate`](../i-1/imageDilate.md) · [`imageErode`](../i-2/imageErode.md) · [`imageOpen`](../i-2/imageOpen.md)
<!-- END GENERATED -->

Thins a binary image (Mathcad `thin`), Zhang-Suen algorithm.

## Details

- `imageThin(M, threshold?)` binarizes at `threshold` (default 0.5) and repeats the two Zhang-Suen sub-iterations until nothing changes, leaving one- or two-pixel-wide lines.

## Examples

### Basic Examples

A full block thins to its centre.

```ts
imageThin([
  [1, 1, 1],
  [1, 1, 1],
  [1, 1, 1],
]); // => [[0,0,0],[0,1,0],[0,0,0]]
```

## See Also

[`imageSkeleton`](../i-2/imageSkeleton.md) keeps endpoints on the medial axis, and [`thinning`](../s-v/thinning.md) is the Wolfram surface.
