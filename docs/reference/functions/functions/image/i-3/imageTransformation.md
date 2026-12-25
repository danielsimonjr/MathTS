# imageTransformation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-warps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-warps.ts)

**Surfaces:** functions export

**Usage**

```ts
imageTransformation<T extends RasterImage>(image: T, map: PositionMap, options: ImageTransformationOptions = {}): T
```

**See Also:** [`imageForwardTransformation`](../i-2/imageForwardTransformation.md) · [`imagePerspectiveTransformation`](../i-2/imagePerspectiveTransformation.md)
<!-- END GENERATED -->

Warps an image by a backward position map (Wolfram `ImageTransformation`).

## Details

- `imageTransformation(image, map, options?)` samples, at every cell `p` of the result, the image at `map(p)`; `map` is a `[row, column] => [row, column]` callback, `options.size` (default the image size) shapes the result, `options.resampling` (default `'bilinear'`) interpolates, and `options.padding` fills outside (default `0`).
- Non-finite mapped positions take the padding.

## Examples

### Basic Examples

A horizontal mirror.

```ts
imageTransformation([[1, 2, 3]], function (p) {
  return [p[0], 2 - p[1]];
}); // => [[3,2,1]]
```

## See Also

[`imageForwardTransformation`](../i-2/imageForwardTransformation.md) maps old to new positions, and [`ndAffineTransform`](../n-q/ndAffineTransform.md) is the affine case.
