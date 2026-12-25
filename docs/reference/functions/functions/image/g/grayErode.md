# grayErode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
grayErode(M: Image2D, element: Image2D, options: ElementOriginOptions = {}): number[][]
```

**See Also:** [`grayClose`](grayClose.md) · [`grayDilate`](grayDilate.md) · [`grayOpen`](grayOpen.md) · [`imageClose`](../i-1/imageClose.md) · [`imageDilate`](../i-1/imageDilate.md) · [`imageErode`](../i-2/imageErode.md) · [`imageOpen`](../i-2/imageOpen.md) · [`imageSkeleton`](../i-2/imageSkeleton.md)
<!-- END GENERATED -->

Greyscale erosion over an element window (Mathcad `gray_erode`).

## Details

- `grayErode(M, element, options?)` writes `min over element window - element values`; `options` carries the element `origin`.
- Outside the image the window reads `+Infinity`, so a plain `[[1]]` element is the identity.

## Examples

### Basic Examples

The single-cell element cannot reach a neighbour.

```ts
grayErode(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [0, 1],
    [0, 0],
  ]
); // => [[1,2],[3,4]]
```

## See Also

[`grayDilate`](grayDilate.md) is the paired maximum, and [`greyErosion`](greyErosion.md) is the SciPy N-D form.
