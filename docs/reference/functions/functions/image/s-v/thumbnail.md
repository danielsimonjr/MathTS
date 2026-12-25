# thumbnail

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
thumbnail<T extends RasterImage>(image: T, size: number = 128, options: ImageResizeOptions = {}): T
```

**See Also:** [`borderDimensions`](../b-1/borderDimensions.md) · [`imageAssemble`](../i-1/imageAssemble.md) · [`imageCompose`](../i-1/imageCompose.md) · [`imageCrop`](../i-1/imageCrop.md) · [`imagePad`](../i-2/imagePad.md) · [`imagePartition`](../i-2/imagePartition.md) · [`imageReflect`](../i-2/imageReflect.md) · [`imageResize`](../i-2/imageResize.md)
<!-- END GENERATED -->

Small preview of an image (Wolfram `Thumbnail`).

## Details

- `thumbnail(image, size, options?)` resizes the raster so its longest side is `size`, keeping the aspect ratio, with [`imageResize`](../i-2/imageResize.md) options.

## Examples

### Basic Examples

The preview keeps one row.

```ts
thumbnail([[0, 1]], 2).length; // => 1
```

## See Also

[`imageResize`](../i-2/imageResize.md) resizes to any target.
