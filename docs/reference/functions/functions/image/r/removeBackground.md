# removeBackground

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
removeBackground(image: RasterImage, options: RemoveBackgroundOptions = {}): RasterImage
```

**See Also:** [`borderDimensions`](../b-1/borderDimensions.md) · [`imageAssemble`](../i-1/imageAssemble.md) · [`imageCompose`](../i-1/imageCompose.md) · [`imageCrop`](../i-1/imageCrop.md) · [`imagePad`](../i-2/imagePad.md) · [`imagePartition`](../i-2/imagePartition.md) · [`imageReflect`](../i-2/imageReflect.md) · [`imageResize`](../i-2/imageResize.md)
<!-- END GENERATED -->

Recolours pixels close to a background colour (Wolfram `RemoveBackground`).

## Details

- `removeBackground(image, options?)` composites pixels whose colour distance from `options.background` (default: the per-channel median of the border pixels) is within `options.tolerance` (default `0.1`); the background may be a channel vector matching the image channels.

## Examples

### Basic Examples

The gray image doubles into two planes, background pixels at the base color.

```ts
removeBackground(
  [
    [0, 0],
    [0.9, 0.9],
  ],
  { background: [0] }
); // => [[[0,0],[0,0]],[[0.9,1],[0.9,1]]]
```

## See Also

[`removeAlphaChannel`](removeAlphaChannel.md) is the alpha-plane variant.
