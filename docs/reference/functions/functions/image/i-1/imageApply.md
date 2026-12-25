# imageApply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
imageApply(fn: (...pixels: PixelData[]) => PixelData, ...images: readonly RasterImage[]): RasterImage
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](image.md) · [`imageAdd`](imageAdd.md) · [`imageApplyIndexed`](imageApplyIndexed.md) · [`imageClip`](imageClip.md) · [`imageMultiply`](../i-2/imageMultiply.md)
<!-- END GENERATED -->

Applies a function to every pixel (Wolfram `ImageApply`).

## Details

- `imageApply(fn, ...images)` calls `fn` with one pixel per image (a number for gray, a channel vector for colour) and rebuilds the image from the returned pixels; all images must share height and width, and returns must hold one length.

## Examples

### Basic Examples

Invert each gray pixel.

```ts
imageApply(
  function (v) {
    return 1 - v;
  },
  [[0, 0.25]]
); // => [[1,0.75]]
```

## See Also

[`imageApplyIndexed`](imageApplyIndexed.md) passes the position too, and [`imageScan`](../i-2/imageScan.md) walks pixels without rebuilding.
