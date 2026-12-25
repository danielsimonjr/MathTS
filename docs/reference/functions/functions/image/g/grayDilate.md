# grayDilate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
grayDilate(M: Image2D, element: Image2D, options: ElementOriginOptions = {}): number[][]
```

**See Also:** [`grayClose`](grayClose.md) · [`grayErode`](grayErode.md) · [`grayOpen`](grayOpen.md) · [`imageClose`](../i-1/imageClose.md) · [`imageDilate`](../i-1/imageDilate.md) · [`imageErode`](../i-2/imageErode.md) · [`imageOpen`](../i-2/imageOpen.md) · [`imageSkeleton`](../i-2/imageSkeleton.md)
<!-- END GENERATED -->

Greyscale dilation over an element window (Mathcad `gray_dilate`).

## Details

- `grayDilate(M, element, options?)` writes `max over element window + reflected element values`; `options` carries the element `origin`.

## Examples

### Basic Examples

The reflected corner element pushes each pixel from its top-left neighbour.

```ts
grayDilate(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 0],
    [0, 0],
  ]
); // => [[2,3],[4,5]]
```

## See Also

[`grayErode`](grayErode.md) is the paired minimum, and [`greyDilation`](greyDilation.md) is the SciPy N-D form.
