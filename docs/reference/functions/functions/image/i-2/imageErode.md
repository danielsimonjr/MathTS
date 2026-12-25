# imageErode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
imageErode(M: Image2D, element: Image2D, options: ImageMorphOptions = {}): number[][]
```

**See Also:** [`grayClose`](../g/grayClose.md) · [`grayDilate`](../g/grayDilate.md) · [`grayErode`](../g/grayErode.md) · [`grayOpen`](../g/grayOpen.md) · [`imageClose`](../i-1/imageClose.md) · [`imageDilate`](../i-1/imageDilate.md) · [`imageOpen`](imageOpen.md) · [`imageSkeleton`](imageSkeleton.md)
<!-- END GENERATED -->

Erodes a binary image (Mathcad `erode`): keeps only pixels whose whole element neighbourhood is foreground.

## Details

- `imageErode(M, element, options?)` keeps a pixel when every element-covered cell is set; `options` carries the element `origin` and border `value` (default: outside is empty).

## Examples

### Basic Examples

A single pixel disappears under the 2x2 element.

```ts
imageErode(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  [
    [1, 1],
    [1, 1],
  ]
); // => [[0,0,0],[0,0,0],[0,0,0]]
```

## See Also

[`imageDilate`](../i-1/imageDilate.md) is the paired dilation, and [`imerode`](../i-3/imerode.md) is the N-D MATLAB surface.
