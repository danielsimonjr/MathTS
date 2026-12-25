# grayOpen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
grayOpen(M: Image2D, element: Image2D, options: ElementOriginOptions = {}): number[][]
```

**See Also:** [`grayClose`](grayClose.md) · [`grayDilate`](grayDilate.md) · [`grayErode`](grayErode.md) · [`imageClose`](../i-1/imageClose.md) · [`imageDilate`](../i-1/imageDilate.md) · [`imageErode`](../i-2/imageErode.md) · [`imageOpen`](../i-2/imageOpen.md) · [`imageSkeleton`](../i-2/imageSkeleton.md)
<!-- END GENERATED -->

Greyscale opening (Mathcad `gray_open`): erosion, then dilation.

## Details

- `grayOpen(M, element, options?)` removes bright features thinner than the element; `options` carries the element `origin`.
- The opening never increases the image.

## Examples

### Basic Examples

The narrow single-cell element leaves this ramp unchanged.

```ts
grayOpen(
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

[`grayClose`](grayClose.md) is the dual, and [`greyOpening`](greyOpening.md) is the SciPy N-D form.
