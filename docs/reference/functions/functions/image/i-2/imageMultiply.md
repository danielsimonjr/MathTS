# imageMultiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
imageMultiply(img: RasterImage, ...others: readonly (number | readonly number[] | RasterImage)[]): RasterImage
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md)
<!-- END GENERATED -->

Multiplies images, numbers, or pixel vectors (Wolfram `ImageMultiply`).

## Details

- `imageMultiply(img, ...others)` multiplies channel-wise; a number scales every channel, a vector scales per channel, and an image must match height and width; the result is not clipped.

## Examples

### Basic Examples

```ts
imageMultiply([[0.5, 0.9]], 2); // => [[1,1.8]]
```

## See Also

[`imageAdd`](../i-1/imageAdd.md) and [`imageSubtract`](imageSubtract.md) run the other arithmetic.
