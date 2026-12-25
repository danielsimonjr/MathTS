# grayClose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
grayClose(M: Image2D, element: Image2D, options: ElementOriginOptions = {}): number[][]
```

**See Also:** [`grayDilate`](grayDilate.md) · [`grayErode`](grayErode.md) · [`grayOpen`](grayOpen.md) · [`imageClose`](../i-1/imageClose.md) · [`imageDilate`](../i-1/imageDilate.md) · [`imageErode`](../i-2/imageErode.md) · [`imageOpen`](../i-2/imageOpen.md) · [`imageSkeleton`](../i-2/imageSkeleton.md)
<!-- END GENERATED -->

Greyscale closing (Mathcad `gray_close`): dilation, then erosion.

## Details

- `grayClose(M, element, options?)` fills dark features thinner than the element; `options` carries the element `origin`.
- The closing never decreases the image.

## Examples

### Basic Examples

The narrow single-cell element leaves this ramp unchanged.

```ts
grayClose(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 0],
    [0, 0],
  ]
); // => [[1,2],[3,4]]
```

## See Also

[`grayOpen`](grayOpen.md) is the dual, and [`greyClosing`](greyClosing.md) is the SciPy N-D form.
