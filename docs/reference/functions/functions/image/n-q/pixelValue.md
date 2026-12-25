# pixelValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
pixelValue(img: RasterImage, positions: PixelPosition): PixelData
pixelValue(img: RasterImage, positions: readonly PixelPosition[]): PixelData[]
pixelValue(img: RasterImage, positions: PixelPosition | readonly PixelPosition[]): PixelData | PixelData[]
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md)
<!-- END GENERATED -->

Reads pixels at positions (Wolfram `PixelValue`).

## Details

- `pixelValue(img, positions)` reads `[row, column]` positions (0-based, fractions allowed); a single position returns one number (or channel vector), a list returns one per position.

## Examples

### Basic Examples

Row 1, column 0 of the 2x2 image.

```ts
pixelValue(
  [
    [1, 2],
    [3, 4],
  ],
  [1, 0]
); // => 3
```

## See Also

[`imageValue`](../i-3/imageValue.md) uses `ImageValue`'s coordinate convention, and [`pixelValuePositions`](pixelValuePositions.md) is the inverse map.
