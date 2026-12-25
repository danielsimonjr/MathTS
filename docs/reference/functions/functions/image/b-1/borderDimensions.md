# borderDimensions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
borderDimensions(image: RasterImage, tolerance: number = 0): BorderWidths
```

**See Also:** [`imageAssemble`](../i-1/imageAssemble.md) · [`imageCompose`](../i-1/imageCompose.md) · [`imageCrop`](../i-1/imageCrop.md) · [`imagePad`](../i-2/imagePad.md) · [`imagePartition`](../i-2/imagePartition.md) · [`imageReflect`](../i-2/imageReflect.md) · [`imageResize`](../i-2/imageResize.md) · [`imageTake`](../i-3/imageTake.md)
<!-- END GENERATED -->

Widths of the uniform border of an image (Wolfram `BorderDimensions`).

## Details

- `borderDimensions(image, tolerance?)` grows each side inward while every channel value stays within `tolerance` (default `0`) of the corner pixel; the result is `[[top, bottom], [left, right]]`.

## Examples

### Basic Examples

One uniform border line on each side of the single non-uniform centre.

```ts
borderDimensions([
  [0, 0, 0],
  [0, 1, 0],
  [0, 0, 0],
]); // => [[1,1],[1,1]]
```

## See Also

[`imageCrop`](../i-1/imageCrop.md) removes the border this measures.
