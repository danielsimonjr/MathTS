# imageApplyIndexed

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
imageApplyIndexed(fn: (pixel: PixelData, position: [number, number]) => PixelData, img: RasterImage): RasterImage
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](image.md) · [`imageAdd`](imageAdd.md) · [`imageApply`](imageApply.md) · [`imageClip`](imageClip.md) · [`imageMultiply`](../i-2/imageMultiply.md)
<!-- END GENERATED -->

Applies a function of pixel and position (Wolfram `ImageApplyIndexed`).

## Details

- `imageApplyIndexed(fn, img)` calls `fn(pixel, [row, column])` for every pixel and rebuilds the image from the returned values.

## Examples

### Basic Examples

The pixel value replaced by its flat position sum.

```ts
imageApplyIndexed(
  function (v, p) {
    return p[0] + p[1];
  },
  [[9, 9]]
); // => [[0,1]]
```

## See Also

[`imageApply`](imageApply.md) ignores the position.
