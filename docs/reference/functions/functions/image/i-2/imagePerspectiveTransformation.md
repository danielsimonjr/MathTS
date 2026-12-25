# imagePerspectiveTransformation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-warps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-warps.ts)

**Surfaces:** functions export

**Usage**

```ts
imagePerspectiveTransformation<T extends RasterImage>(image: T, matrix: readonly (readonly number[])[], options: ImageTransformationOptions = {}): T
```

**See Also:** [`imageForwardTransformation`](imageForwardTransformation.md) · [`imageTransformation`](../i-3/imageTransformation.md)
<!-- END GENERATED -->

Warps an image through a 3x3 homography (Wolfram `ImagePerspectiveTransformation`).

## Details

- `imagePerspectiveTransformation(image, m, options?)` applies the homogeneous matrix `m` to every output position and samples the source (`options.resampling`, default `'bilinear'`; `options.size` shapes the result; `options.padding` fills outside, default `0`).

## Examples

### Basic Examples

The identity homography keeps the image, sized to the raster.

```ts
imagePerspectiveTransformation(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 0, 0],
    [0, 1, 0],
  ]
).length; // => 2
```

## See Also

[`imageTransformation`](../i-3/imageTransformation.md) takes a callback instead of a matrix.
