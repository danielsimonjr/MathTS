# imageOpen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
imageOpen(M: Image2D, element: Image2D, options: ImageMorphOptions = {}): number[][]
```

**See Also:** [`grayClose`](../g/grayClose.md) · [`grayDilate`](../g/grayDilate.md) · [`grayErode`](../g/grayErode.md) · [`grayOpen`](../g/grayOpen.md) · [`imageClose`](../i-1/imageClose.md) · [`imageDilate`](../i-1/imageDilate.md) · [`imageErode`](imageErode.md) · [`imageSkeleton`](imageSkeleton.md)
<!-- END GENERATED -->

Opens a binary image (Mathcad `open`): erosion, then dilation.

## Details

- `imageOpen(M, element, options?)` removes foreground features thinner than the element; `options` carries the element `origin` and border `value`.

## Examples

### Basic Examples

A single pixel disappears.

```ts
imageOpen(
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

[`imageClose`](../i-1/imageClose.md) is the dual, and [`imopen`](../i-4/imopen.md) is the N-D MATLAB surface.
