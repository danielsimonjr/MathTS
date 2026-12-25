# imageAssemble

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
imageAssemble(grid: readonly (readonly RasterImage[])[], options: ImageAssembleOptions = {}): RasterImage
```

**See Also:** [`borderDimensions`](../b-1/borderDimensions.md) · [`imageCompose`](imageCompose.md) · [`imageCrop`](imageCrop.md) · [`imagePad`](../i-2/imagePad.md) · [`imagePartition`](../i-2/imagePartition.md) · [`imageReflect`](../i-2/imageReflect.md) · [`imageResize`](../i-2/imageResize.md) · [`imageTake`](../i-3/imageTake.md)
<!-- END GENERATED -->

Joins a grid of images to one image (Wolfram `ImageAssemble`).

## Details

- `imageAssemble(grid, options?)` concatenates the rows of images vertically (top first); every row must hold the same number of images, all sharing the channel count.
- `options.fit` is `'exact'` (default: sizes must match per grid cell) or `'pad'` (each cell centres on its row/column maximum), and `options.background` fills padding (default `0`).

## Examples

### Basic Examples

Two 1x1 images join to a 1x2 raster.

```ts
imageAssemble([[[[1]], [[2]]]]); // => [[1,2]]
```

## See Also

[`imagePartition`](../i-2/imagePartition.md) cuts the image back apart.
