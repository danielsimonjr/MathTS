# histogramTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/wolfram-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/wolfram-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
histogramTransform<T extends RasterImage>(image: T, target?: RasterImage | ((fraction: number) => number)): T
```

**See Also:** [`blur`](../b-1/blur.md) · [`brightnessEqualize`](../b-1/brightnessEqualize.md) · [`curvatureFlowFilter`](../c/curvatureFlowFilter.md) · [`fourierDCTFilter`](../f/fourierDCTFilter.md) · [`gaborFilter`](../g/gaborFilter.md) · [`gradientOrientationFilter`](../g/gradientOrientationFilter.md) · [`imageDeconvolve`](../i-1/imageDeconvolve.md) · [`laplacianGaussianFilter`](../k-l/laplacianGaussianFilter.md)
<!-- END GENERATED -->

Matches an image's histogram to a target (Wolfram `HistogramTransform`).

## Details

- `histogramTransform(image, target?)` remaps each plane through the CDF-matching LUT toward the target raster, or toward a quantile function `(fraction) => number`; without a target the mapping is the identity on the sorted levels.
- Matching a raster to itself returns the levels unchanged.

## Examples

### Basic Examples

A self-match is the identity.

```ts
histogramTransform([[0.2, 0.8]], [[0.2, 0.8]]); // => [[0.2,0.8]]
```

## See Also

[`imhistmatch`](../i-4/imhistmatch.md) is the MATLAB surface.
