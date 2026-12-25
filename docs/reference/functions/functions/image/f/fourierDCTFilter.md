# fourierDCTFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/wolfram-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/wolfram-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
fourierDCTFilter<T extends RasterImage>(image: T, noise?: number, blockSize: number = 8): T
```

**See Also:** [`blur`](../b-1/blur.md) · [`brightnessEqualize`](../b-1/brightnessEqualize.md) · [`curvatureFlowFilter`](../c/curvatureFlowFilter.md) · [`gaborFilter`](../g/gaborFilter.md) · [`gradientOrientationFilter`](../g/gradientOrientationFilter.md) · [`histogramTransform`](../h/histogramTransform.md) · [`imageDeconvolve`](../i-1/imageDeconvolve.md) · [`laplacianGaussianFilter`](../k-l/laplacianGaussianFilter.md)
<!-- END GENERATED -->

Block-DCT denoising (Wolfram `FourierDCTFilter`-style).

## Details

- `fourierDCTFilter(image, noise?, blockSize?)` splits each plane into `blockSize` tiles (default `8`), thresholds the DCT of each tile by the noise scale, and reassembles.

## Examples

### Basic Examples

The output keeps the input size.

```ts
fourierDCTFilter([[0.2, 0.8]], 0.1, 8).length; // => 1
```

## See Also

[`dct2`](../d-e/dct2.md) is the block transform inside.
