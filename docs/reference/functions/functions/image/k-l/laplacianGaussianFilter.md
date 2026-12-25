# laplacianGaussianFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/wolfram-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/wolfram-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
laplacianGaussianFilter<T extends RasterImage>(image: T, radius: number, sigma: number = radius / 2): T
```

**See Also:** [`blur`](../b-1/blur.md) · [`brightnessEqualize`](../b-1/brightnessEqualize.md) · [`curvatureFlowFilter`](../c/curvatureFlowFilter.md) · [`fourierDCTFilter`](../f/fourierDCTFilter.md) · [`gaborFilter`](../g/gaborFilter.md) · [`gradientOrientationFilter`](../g/gradientOrientationFilter.md) · [`histogramTransform`](../h/histogramTransform.md) · [`imageDeconvolve`](../i-1/imageDeconvolve.md)
<!-- END GENERATED -->

Smoothing radius for the Laplacian of Gaussian (Wolfram `LaplacianGaussianFilter`).

## Details

- `laplacianGaussianFilter(image, radius, sigma?)` applies the LoG with pixel window `radius` and Gaussian `sigma` (default `radius / 2`); boundaries extend nearest.

## Examples

### Basic Examples

A delta response keeps the image size.

```ts
laplacianGaussianFilter(
  [
    [0, 0],
    [0, 1],
  ],
  1,
  0.5
).length; // => 2
```

## See Also

[`gaussianLaplace`](../g/gaussianLaplace.md) is the SciPy surface with the same mathematics.
