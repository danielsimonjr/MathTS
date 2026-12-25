# imageCorners

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-features/feature-detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-features/feature-detect.ts)

**Surfaces:** functions export

**Usage**

```ts
imageCorners(image: RasterImage, options: ImageCornersOptions = {}): [number, number][]
```

**See Also:** [`imageKeypoints`](../i-2/imageKeypoints.md) · [`imageLines`](../i-2/imageLines.md)
<!-- END GENERATED -->

Corner detection by Shi-Tomasi or Harris response (Wolfram `ImageCorners`).

## Details

- `imageCorners(image, options?)` computes the structure-tensor response at `options.sigma` (default `1`) — `'shiTomasi'` (default) or `'harris'` — and returns the `[row, column]` positions above `options.threshold` (and a `maxFeatures` cap when given).
- A featureless image returns an empty list; unknown method names throw.

## Examples

### Basic Examples

No corners in a flat image.

```ts
imageCorners([
  [0.5, 0.5],
  [0.5, 0.5],
]).length; // => 0
```

## See Also

[`imageKeypoints`](../i-2/imageKeypoints.md) adds scale to the response.
