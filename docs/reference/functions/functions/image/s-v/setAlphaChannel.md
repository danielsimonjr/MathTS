# setAlphaChannel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
setAlphaChannel(image: RasterImage, alpha: number | Image2D = 1): RasterImage
```

**See Also:** [`borderDimensions`](../b-1/borderDimensions.md) · [`imageAssemble`](../i-1/imageAssemble.md) · [`imageCompose`](../i-1/imageCompose.md) · [`imageCrop`](../i-1/imageCrop.md) · [`imagePad`](../i-2/imagePad.md) · [`imagePartition`](../i-2/imagePartition.md) · [`imageReflect`](../i-2/imageReflect.md) · [`imageResize`](../i-2/imageResize.md)
<!-- END GENERATED -->

Writes the alpha plane of an image (Wolfram `SetAlphaChannel`).

## Details

- `setAlphaChannel(image, alpha?)` appends (or replaces) the alpha channel with a scalar (default `1`) or an `H x W` plane; the plane must match the image size.
- The output raster has the channel count plus the alpha channel.

## Examples

### Basic Examples

Adding alpha grows the raster by one channel plane.

```ts
setAlphaChannel([[1]], [[0.5]]).length; // => 1
```

## See Also

[`alphaChannel`](../a/alphaChannel.md) reads the plane, and [`removeAlphaChannel`](../r/removeAlphaChannel.md) drops it.
