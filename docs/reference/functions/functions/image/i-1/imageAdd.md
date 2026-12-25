# imageAdd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
imageAdd(img: RasterImage, ...others: readonly (number | readonly number[] | RasterImage)[]): RasterImage
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](image.md) · [`imageApply`](imageApply.md) · [`imageApplyIndexed`](imageApplyIndexed.md) · [`imageClip`](imageClip.md) · [`imageMultiply`](../i-2/imageMultiply.md)
<!-- END GENERATED -->

Adds images, numbers, or pixel vectors (Wolfram `ImageAdd`).

## Details

- `imageAdd(img, ...others)` sums channel-wise; a number adds to every channel, a vector adds per channel, and an image must match height and width; the result is not clipped.
- A gray operand broadcasts over a colour image's channels.

## Examples

### Basic Examples

```ts
imageAdd([[0.1, 0.2]], [[0.3, 0.4]]); // => [[0.4,0.6000000000000001]]
```

## See Also

[`imageSubtract`](../i-2/imageSubtract.md) and [`imageMultiply`](../i-2/imageMultiply.md) run the other arithmetic, and [`imadd`](../i-1/imadd.md) saturates by dtype.
