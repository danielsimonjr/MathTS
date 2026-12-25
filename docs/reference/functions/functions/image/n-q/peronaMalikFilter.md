# peronaMalikFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/wolfram-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/wolfram-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
peronaMalikFilter<T extends RasterImage>(image: T, time: number = 5, k: number = 0.05): T
```

**See Also:** [`blur`](../b-1/blur.md) · [`brightnessEqualize`](../b-1/brightnessEqualize.md) · [`curvatureFlowFilter`](../c/curvatureFlowFilter.md) · [`fourierDCTFilter`](../f/fourierDCTFilter.md) · [`gaborFilter`](../g/gaborFilter.md) · [`gradientOrientationFilter`](../g/gradientOrientationFilter.md) · [`histogramTransform`](../h/histogramTransform.md) · [`imageDeconvolve`](../i-1/imageDeconvolve.md)
<!-- END GENERATED -->

Perona-Malik anisotropic diffusion (Wolfram `PeronaMalikFilter`).

## Details

- `peronaMalikFilter(image, time?, k?)` runs [`imdiffusefilt`](../i-3/imdiffusefilt.md) per plane with conduction threshold `k` (default `0.05`) over `time` units (default `5`).

## Examples

### Basic Examples

A short run barely moves this step.

```ts
peronaMalikFilter([[0.2, 0.8]], 0.1); // => [[0.2,0.8]]
```

## See Also

[`imdiffusefilt`](../i-3/imdiffusefilt.md) exposes the MATLAB option set.
