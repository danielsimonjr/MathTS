# imageDilate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
imageDilate(M: Image2D, element: Image2D, options: ImageMorphOptions = {}): number[][]
```

**See Also:** [`grayClose`](../g/grayClose.md) · [`grayDilate`](../g/grayDilate.md) · [`grayErode`](../g/grayErode.md) · [`grayOpen`](../g/grayOpen.md) · [`imageClose`](imageClose.md) · [`imageErode`](../i-2/imageErode.md) · [`imageOpen`](../i-2/imageOpen.md) · [`imageSkeleton`](../i-2/imageSkeleton.md)
<!-- END GENERATED -->

Dilates a binary image (Mathcad `dilate`): stamps the structuring element, origin at its centre, on every foreground pixel.

## Details

- `imageDilate(M, element, options?)` marks every pixel covered by the translated element; `options` carries the element `origin` and border `value`.

## Examples

### Basic Examples

A one-pixel element pair grows two pixels.

```ts
imageDilate(
  [
    [0, 1, 0],
    [0, 0, 0],
    [0, 0, 0],
  ],
  [
    [1, 0],
    [0, 1],
  ]
); // => [[0,1,0],[0,0,1],[0,0,0]]
```

## See Also

[`imageErode`](../i-2/imageErode.md) is the paired erosion, and [`imdilate`](../i-3/imdilate.md) is the N-D MATLAB surface.
