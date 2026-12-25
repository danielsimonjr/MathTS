# imageTrim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
imageTrim<T extends RasterImage>(image: T, positions: readonly (readonly [number, number])[], margin: number = 0, padding?: ImagePadding): T
```

**See Also:** [`borderDimensions`](../b-1/borderDimensions.md) · [`imageAssemble`](../i-1/imageAssemble.md) · [`imageCompose`](../i-1/imageCompose.md) · [`imageCrop`](../i-1/imageCrop.md) · [`imagePad`](../i-2/imagePad.md) · [`imagePartition`](../i-2/imagePartition.md) · [`imageReflect`](../i-2/imageReflect.md) · [`imageResize`](../i-2/imageResize.md)
<!-- END GENERATED -->

Smallest window containing given positions (Wolfram `ImageTrim`).

## Details

- `imageTrim(image, positions, margin?, padding?)` returns the bounding box of the `[row, column]` positions grown by `margin` (default `0`); without `padding` the box clips at the image border.

## Examples

### Basic Examples

One position yields a 1x1 window by default.

```ts
imageTrim(
  [
    [1, 2],
    [3, 4],
  ],
  [[1, 1]],
  0
).length; // => 1
```

## See Also

[`imageCrop`](../i-1/imageCrop.md) centres a window instead.
