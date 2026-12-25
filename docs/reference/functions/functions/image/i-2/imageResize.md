# imageResize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
imageResize<T extends RasterImage>(image: T, size: number | readonly [number, number], options: ImageResizeOptions = {}): T
```

**See Also:** [`borderDimensions`](../b-1/borderDimensions.md) · [`imageAssemble`](../i-1/imageAssemble.md) · [`imageCompose`](../i-1/imageCompose.md) · [`imageCrop`](../i-1/imageCrop.md) · [`imagePad`](imagePad.md) · [`imagePartition`](imagePartition.md) · [`imageReflect`](imageReflect.md) · [`imageTake`](../i-3/imageTake.md)
<!-- END GENERATED -->

Resizes a raster with bilinear interpolation (Wolfram `ImageResize`).

## Details

- `imageResize(image, size, options?)` maps the raster to `[width, height]` (or a square) with `options.resampling` (`'bilinear'` (default), `'nearest'`, or a cubic form).

## Examples

### Basic Examples

Upsample a two-pixel line to four.

```ts
imageResize([[0, 1]], [4, 1], { resampling: 'bilinear' }); // => [[0,0.25,0.75,1]]
```

## See Also

[`imresize`](../i-5/imresize.md) is the MATLAB surface, and [`thumbnail`](../s-v/thumbnail.md) fixes a target length.
