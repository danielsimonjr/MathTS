# gradientOrientationFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/wolfram-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/wolfram-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
gradientOrientationFilter<T extends RasterImage>(image: T, radius: number = 2): T
```

**See Also:** [`blur`](../b-1/blur.md) · [`brightnessEqualize`](../b-1/brightnessEqualize.md) · [`curvatureFlowFilter`](../c/curvatureFlowFilter.md) · [`fourierDCTFilter`](../f/fourierDCTFilter.md) · [`gaborFilter`](gaborFilter.md) · [`histogramTransform`](../h/histogramTransform.md) · [`imageDeconvolve`](../i-1/imageDeconvolve.md) · [`laplacianGaussianFilter`](../k-l/laplacianGaussianFilter.md)
<!-- END GENERATED -->

Gradient orientation smoothing (Wolfram `GradientOrientedFilter`-style).

## Details

- `gradientOrientationFilter(image, radius?)` smooths each plane with a Gaussian at `radius / 2` (window `radius`), combining the row and column derivatives the filter computes internally.

## Examples

### Basic Examples

The image keeps its size.

```ts
gradientOrientationFilter(
  [
    [1, 0],
    [0, 1],
  ],
  1
).length; // => 2
```

## See Also

[`imgaussfilt`](../i-4/imgaussfilt.md) smooths without orientation.
