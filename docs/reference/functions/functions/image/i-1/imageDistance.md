# imageDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
imageDistance(a: RasterImage, b: RasterImage, method: ImageDistanceFunction = 'euclidean'): number
```

**See Also:** [`imageMeasurements`](../i-2/imageMeasurements.md)
<!-- END GENERATED -->

Distance between two images (Wolfram `ImageDistance`).

## Details

- `imageDistance(a, b, method?)` measures the raster difference; `'euclidean'` (default) sums squared channel differences before the root, and the other named methods (`'meanEuclidean'`, `'meanSquaredError'`, cosine/angle forms, ...) share the same pixel loop.
- Both rasters must match in height, width, and channels.

## Examples

### Basic Examples

The 3-4-5 triangle over the two channels.

```ts
imageDistance([[0, 0]], [[3, 4]]); // => 5
```

## See Also

[`imageMeasurements`](../i-2/imageMeasurements.md) summarises a single image.
