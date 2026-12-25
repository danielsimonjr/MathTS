# curvatureFlowFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/wolfram-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/wolfram-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
curvatureFlowFilter<T extends RasterImage>(image: T, time: number = 5, k: number = Infinity): T
```

**See Also:** [`blur`](../b-1/blur.md) · [`brightnessEqualize`](../b-1/brightnessEqualize.md) · [`fourierDCTFilter`](../f/fourierDCTFilter.md) · [`gaborFilter`](../g/gaborFilter.md) · [`gradientOrientationFilter`](../g/gradientOrientationFilter.md) · [`histogramTransform`](../h/histogramTransform.md) · [`imageDeconvolve`](../i-1/imageDeconvolve.md) · [`laplacianGaussianFilter`](../k-l/laplacianGaussianFilter.md)
<!-- END GENERATED -->

Curvature smoothing over a diffusion time (Wolfram `CurvatureFlowFilter`).

## Details

- `curvatureFlowFilter(image, time?, k?)` runs 0.1-time-step curvature diffusion for `time` units (default 5); `k` bounds the edge contrast kept (default `Infinity`), and negative times throw.

## Examples

### Basic Examples

Time 0 is the identity.

```ts
curvatureFlowFilter([[0.2, 0.8]], 0); // => [[0.2,0.8]]
```

## See Also

[`imdiffusefilt`](../i-3/imdiffusefilt.md) is the MATLAB anisotropic surface.
