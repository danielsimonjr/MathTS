# imageKeypoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-features/feature-detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-features/feature-detect.ts)

**Surfaces:** functions export

**Usage**

```ts
imageKeypoints(image: RasterImage, options: ImageKeypointsOptions = {}): ImageKeypoint[]
```

**See Also:** [`imageCorners`](../i-1/imageCorners.md) · [`imageLines`](imageLines.md)
<!-- END GENERATED -->

Scale-space interest points (Wolfram `ImageKeypoints`).

## Details

- `imageKeypoints(image, options?)` builds a Gaussian scale space between `options.minSigma` (default `1`) and `options.maxSigma` (default `8`) over `options.numSigma` steps (default `8`), keeps DoG maxima above `options.threshold` (default `0.05`), and returns keypoint records (position, scale, response).
- A featureless image returns an empty list; `maxSigma < minSigma` throws.

## Examples

### Basic Examples

A high threshold keeps nothing in a flat image.

```ts
imageKeypoints(
  [
    [0.5, 0.5],
    [0.5, 0.5],
  ],
  { threshold: 1 }
).length; // => 0
```

## See Also

[`imageCorners`](../i-1/imageCorners.md) is the single-scale response.
