# imageForwardTransformation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-warps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-warps.ts)

**Surfaces:** functions export

**Usage**

```ts
imageForwardTransformation<T extends RasterImage>(image: T, map: PositionMap, options: ForwardTransformationOptions = {}): T
```

**See Also:** [`imagePerspectiveTransformation`](imagePerspectiveTransformation.md) · [`imageTransformation`](../i-3/imageTransformation.md)
<!-- END GENERATED -->

Warps an image by a forward position map (Wolfram `ImageForwardTransformation`).

## Details

- `imageForwardTransformation(image, map, options?)` moves the image value at `p` to `map(p)`, filling the mapped pixel-centre triangles with linear interpolation, so a continuous map leaves no holes; overlapping targets keep the later raster order.
- `options.size` shapes the result (default the image size) and `options.background` fills unmapped cells (default `0`).

## Examples

### Basic Examples

A horizontal mirror.

```ts
imageForwardTransformation([[1, 2, 3]], function (p) {
  return [p[0], 2 - p[1]];
}); // => [[3,2,1]]
```

## See Also

[`imageTransformation`](../i-3/imageTransformation.md) is the backward form.
