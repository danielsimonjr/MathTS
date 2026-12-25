# imageCompose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
imageCompose<T extends RasterImage>(image: T, overlay: RasterImage, options: ImageComposeOptions = {}): T
```

**See Also:** [`borderDimensions`](../b-1/borderDimensions.md) · [`imageAssemble`](imageAssemble.md) · [`imageCrop`](imageCrop.md) · [`imagePad`](../i-2/imagePad.md) · [`imagePartition`](../i-2/imagePartition.md) · [`imageReflect`](../i-2/imageReflect.md) · [`imageResize`](../i-2/imageResize.md) · [`imageTake`](../i-3/imageTake.md)
<!-- END GENERATED -->

Lays an overlay image over a base image (Wolfram `ImageCompose`).

## Details

- `imageCompose(image, overlay, options?)` blends `(1 - opacity) * image + opacity * overlay` where the overlay covers, centred by `options.position` (default: the base's centre); the result has the base's size.
- `options.opacity` is a number in `[0, 1]` (default `1`) or a per-overlay-pixel alpha plane matching the overlay size.

## Examples

### Basic Examples

Half strength.

```ts
imageCompose([[0, 0]], [[1, 1]], { opacity: 0.5 }); // => [[0.5,0.5]]
```

## See Also

[`blend`](../b-1/blend.md) mixes whole images positionally, and [`alphaChannel`](../a/alphaChannel.md) carries per-pixel alpha.
