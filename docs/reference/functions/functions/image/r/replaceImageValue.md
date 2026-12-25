# replaceImageValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
replaceImageValue<T extends RasterImage>(img: T, positions: PixelPosition | readonly PixelPosition[], value: PixelData): T
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md)
<!-- END GENERATED -->

Sets the pixels at fractional positions (Wolfram `ReplaceImageValue`).

## Details

- `replaceImageValue(img, positions, value)` writes `value` at the pixel CONTAINING each `[row, column]` position (fractions round to the nearest raster cell); the input raster is not changed.

## Examples

### Basic Examples

Fraction `(1.2, 0.5)` lands in row 1, column 1 (rounding toward the nearest cell).

```ts
replaceImageValue(
  [
    [0, 5],
    [9, 9],
  ],
  [1.2, 0.5],
  1
); // => [[0,5],[9,1]]
```

## See Also

[`replacePixelValue`](replacePixelValue.md) takes integer positions.
