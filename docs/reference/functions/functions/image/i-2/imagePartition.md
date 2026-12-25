# imagePartition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
imagePartition<T extends RasterImage>(image: T, size: number | readonly [number, number], offset: number | readonly [number, number] = size): T[][]
```

**See Also:** [`borderDimensions`](../b-1/borderDimensions.md) · [`imageAssemble`](../i-1/imageAssemble.md) · [`imageCompose`](../i-1/imageCompose.md) · [`imageCrop`](../i-1/imageCrop.md) · [`imagePad`](imagePad.md) · [`imageReflect`](imageReflect.md) · [`imageResize`](imageResize.md) · [`imageTake`](../i-3/imageTake.md)
<!-- END GENERATED -->

Cuts an image into tiles (Wolfram `ImagePartition`).

## Details

- `imagePartition(image, size, offset?)` walks tiles of `[width, height]` (or a square size) with step `offset` (default the size) from the top-left; tiles that do not fit are dropped.
- The grid rows come from the top, and [`imageAssemble`](../i-1/imageAssemble.md) can join them again.

## Examples

### Basic Examples

A 2x2 image splits into four 1x1 tiles (two rows).

```ts
imagePartition(
  [
    [1, 2],
    [3, 4],
  ],
  [1, 1]
).length; // => 2
```

## See Also

[`imageAssemble`](../i-1/imageAssemble.md) inverts the cut.
