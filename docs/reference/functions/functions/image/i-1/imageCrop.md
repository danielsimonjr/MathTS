# imageCrop

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
imageCrop<T extends RasterImage>(image: T, size?: number | readonly [number, number], padding: ImagePadding = 0): T
```

**See Also:** [`borderDimensions`](../b-1/borderDimensions.md) · [`imageAssemble`](imageAssemble.md) · [`imageCompose`](imageCompose.md) · [`imagePad`](../i-2/imagePad.md) · [`imagePartition`](../i-2/imagePartition.md) · [`imageReflect`](../i-2/imageReflect.md) · [`imageResize`](../i-2/imageResize.md) · [`imageTake`](../i-3/imageTake.md)
<!-- END GENERATED -->

Crops the uniform border or a centred window (Wolfram `ImageCrop`).

## Details

- `imageCrop(image, size?, padding?)` without a size removes the uniform border (via [`borderDimensions`](../b-1/borderDimensions.md)); with a size `[width, height]` it keeps the centred window and fills overhang with `padding` (default `0`).

## Examples

### Basic Examples

The central pixel survives the uniform border cut.

```ts
imageCrop([
  [0, 0, 0],
  [0, 1, 0],
  [0, 0, 0],
]); // => [[1]]
```

## See Also

[`imcrop`](../i-3/imcrop.md) crops an explicit rectangle, and [`imageTrim`](../i-3/imageTrim.md) wraps positions.
