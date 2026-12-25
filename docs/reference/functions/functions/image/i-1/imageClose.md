# imageClose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
imageClose(M: Image2D, element: Image2D, options: ImageMorphOptions = {}): number[][]
```

**See Also:** [`grayClose`](../g/grayClose.md) · [`grayDilate`](../g/grayDilate.md) · [`grayErode`](../g/grayErode.md) · [`grayOpen`](../g/grayOpen.md) · [`imageDilate`](imageDilate.md) · [`imageErode`](../i-2/imageErode.md) · [`imageOpen`](../i-2/imageOpen.md) · [`imageSkeleton`](../i-2/imageSkeleton.md)
<!-- END GENERATED -->

Closes a binary image (Mathcad `close`): dilation, then erosion.

## Details

- `imageClose(M, element, options?)` fills background features thinner than the element; `options` carries the element `origin` and border `value`.

## Examples

### Basic Examples

With the 1x1 element the closing is the identity.

```ts
imageClose(
  [
    [1, 1, 1],
    [1, 0, 1],
    [1, 1, 1],
  ],
  [[1]]
); // => [[1,1,1],[1,0,1],[1,1,1]]
```

## See Also

[`imageOpen`](../i-2/imageOpen.md) is the dual, and [`imclose`](../i-3/imclose.md) is the N-D MATLAB surface.
