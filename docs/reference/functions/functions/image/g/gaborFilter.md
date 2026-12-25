# gaborFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/wolfram-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/wolfram-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
gaborFilter<T extends RasterImage>(image: T, radius: number, waveVector: readonly [number, number], phase: number = 0, sigma: number = radius / 2): T
```

**See Also:** [`blur`](../b-1/blur.md) · [`brightnessEqualize`](../b-1/brightnessEqualize.md) · [`curvatureFlowFilter`](../c/curvatureFlowFilter.md) · [`fourierDCTFilter`](../f/fourierDCTFilter.md) · [`gradientOrientationFilter`](gradientOrientationFilter.md) · [`histogramTransform`](../h/histogramTransform.md) · [`imageDeconvolve`](../i-1/imageDeconvolve.md) · [`laplacianGaussianFilter`](../k-l/laplacianGaussianFilter.md)
<!-- END GENERATED -->

Applies a complex Gabor kernel to an image (Wolfram `GaborFilter`).

## Details

- `gaborFilter(image, radius, waveVector, phase?, sigma?)` convolves each plane with the Gabor wave `exp(i (k . x + phase))` under a Gaussian of half-width `radius` (sigma defaults `radius / 2`).

## Examples

### Basic Examples

The filtered image keeps the input size.

```ts
gaborFilter(
  [
    [1, 0],
    [0, 1],
  ],
  1,
  [1, 0]
).length; // => 2
```

## See Also

[`gabor`](../g/gabor.md) (MATLAB) builds filter objects, and [`imgaborfilt`](../i-4/imgaborfilt.md) returns magnitude and phase.
