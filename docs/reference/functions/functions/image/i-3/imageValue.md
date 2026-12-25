# imageValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
imageValue(img: RasterImage, positions: PixelPosition, options?: ImageValueOptions): PixelData
imageValue(img: RasterImage, positions: readonly PixelPosition[], options?: ImageValueOptions): PixelData[]
imageValue(img: RasterImage, positions: PixelPosition | readonly PixelPosition[], options: ImageValueOptions = {}): PixelData | PixelData[]
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md)
<!-- END GENERATED -->

Reads a pixel value at a scaled position (Wolfram `ImageValue`).

## Details

- `imageValue(img, position)` reads the pixel at a `[row, column]` position on the image's own grid; see [`pixelValue`](../n-q/pixelValue.md) for the raw raster convention.

## Examples

### Basic Examples

The top-left pixel.

```ts
imageValue(
  [
    [1, 2],
    [3, 4],
  ],
  [0, 0]
); // => 1
```

## See Also

[`pixelValue`](../n-q/pixelValue.md) is the raw raster form.
