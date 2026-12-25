# removeAlphaChannel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
removeAlphaChannel(image: RasterImage, background?: number | readonly number[]): RasterImage
```

**See Also:** [`borderDimensions`](../b-1/borderDimensions.md) · [`imageAssemble`](../i-1/imageAssemble.md) · [`imageCompose`](../i-1/imageCompose.md) · [`imageCrop`](../i-1/imageCrop.md) · [`imagePad`](../i-2/imagePad.md) · [`imagePartition`](../i-2/imagePartition.md) · [`imageReflect`](../i-2/imageReflect.md) · [`imageResize`](../i-2/imageResize.md)
<!-- END GENERATED -->

Removes the alpha channel from an image (Wolfram `RemoveAlphaChannel`).

## Details

- `removeAlphaChannel(image, background?)` drops the trailing alpha channel; `background` composites the image over that colour first. An image without alpha returns a copy.

## Examples

### Basic Examples

A one-pixel raster loses its alpha plane.

```ts
removeAlphaChannel([[[1, 0.5]]]).length; // => 1
```

## See Also

[`setAlphaChannel`](../s-v/setAlphaChannel.md) adds the plane, and [`removeBackground`](removeBackground.md) recolours it.
