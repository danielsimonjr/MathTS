# replacePixelValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
replacePixelValue<T extends RasterImage>(img: T, positions: PixelPosition | readonly PixelPosition[], value: PixelData): T
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md)
<!-- END GENERATED -->

Sets the pixels at integer positions (Wolfram `ReplacePixelValue`).

## Details

- `replacePixelValue(img, positions, value)` writes `value` (a number, or a channel vector) at each 0-based `[row, column]` position; the input raster is not changed.

## Examples

### Basic Examples

Setting the bottom-right pixel.

```ts
replacePixelValue(
  [
    [1, 2],
    [3, 4],
  ],
  [1, 1],
  9
); // => [[1,2],[3,9]]
```

## See Also

[`pixelValue`](../n-q/pixelValue.md) reads the same positions.
