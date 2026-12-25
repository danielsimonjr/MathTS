# brightnessEqualize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/wolfram-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/wolfram-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
brightnessEqualize<T extends RasterImage>(image: T, options: BrightnessEqualizeOptions = {}): T
```

**See Also:** [`blur`](blur.md) · [`curvatureFlowFilter`](../c/curvatureFlowFilter.md) · [`fourierDCTFilter`](../f/fourierDCTFilter.md) · [`gaborFilter`](../g/gaborFilter.md) · [`gradientOrientationFilter`](../g/gradientOrientationFilter.md) · [`histogramTransform`](../h/histogramTransform.md) · [`imageDeconvolve`](../i-1/imageDeconvolve.md) · [`laplacianGaussianFilter`](../k-l/laplacianGaussianFilter.md)
<!-- END GENERATED -->

Brightness field equalization (Wolfram `BrightnessEqualize`).

## Details

- `brightnessEqualize(image, options?)` rescales each plane so its luminance field is even, optionally weighting `options.` fields; the output keeps the raster.

## Examples

### Basic Examples

The output keeps the input size.

```ts
brightnessEqualize([[0.2, 0.8]]).length; // => 1
```

## See Also

[`imageAdjust`](../i-1/imageAdjust.md) rescales the range, and [`histeq`](../h/histeq.md) equalizes the histogram.
