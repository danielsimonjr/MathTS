# imageTake

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
imageTake<T extends RasterImage>(image: T, rows: TakeRange, columns: TakeRange = [0, -1]): T
```

**See Also:** [`borderDimensions`](../b-1/borderDimensions.md) · [`imageAssemble`](../i-1/imageAssemble.md) · [`imageCompose`](../i-1/imageCompose.md) · [`imageCrop`](../i-1/imageCrop.md) · [`imagePad`](../i-2/imagePad.md) · [`imagePartition`](../i-2/imagePartition.md) · [`imageReflect`](../i-2/imageReflect.md) · [`imageResize`](../i-2/imageResize.md)
<!-- END GENERATED -->

Takes rows and columns of an image (Wolfram `ImageTake`).

## Details

- `imageTake(image, rows, columns?)` selects lines by `n` (first `n`), `-n` (last `n`), or `[from, to]` — 0-based, inclusive, negative bounds from the end; `columns` defaults to all.

## Examples

### Basic Examples

The first row of a 2x2.

```ts
imageTake(
  [
    [1, 2],
    [3, 4],
  ],
  1
); // => [[1,2]]
```

## See Also

[`imcrop`](../i-3/imcrop.md) crops a rectangle, and [`imageTrim`](imageTrim.md) wraps positions.
