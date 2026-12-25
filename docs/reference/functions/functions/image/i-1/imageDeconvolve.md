# imageDeconvolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/wolfram-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/wolfram-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
imageDeconvolve<T extends RasterImage>(image: T, kernel: Image2D, options: ImageDeconvolveOptions = {}): T
```

**See Also:** [`blur`](../b-1/blur.md) · [`brightnessEqualize`](../b-1/brightnessEqualize.md) · [`curvatureFlowFilter`](../c/curvatureFlowFilter.md) · [`fourierDCTFilter`](../f/fourierDCTFilter.md) · [`gaborFilter`](../g/gaborFilter.md) · [`gradientOrientationFilter`](../g/gradientOrientationFilter.md) · [`histogramTransform`](../h/histogramTransform.md) · [`laplacianGaussianFilter`](../k-l/laplacianGaussianFilter.md)
<!-- END GENERATED -->

Deconvolves with a known kernel (Wolfram `ImageDeconvolve`).

## Details

- `imageDeconvolve(image, kernel, options?)` selects a method by `options.method`: `'wiener'` (default) and `'dampedLS'` run [`deconvwnr`](../d-e/deconvwnr.md), `'tikhonov'` runs [`deconvreg`](../d-e/deconvreg.md) with `lrRange: [lambda, lambda]`, `'richardsonLucy'` runs [`deconvlucy`](../d-e/deconvlucy.md) with `numit`; all use periodic borders.
- `options.lambda` (default `0.01`) is the regularization, `options.iterations` the Lucy count; a negative lambda throws.

## Examples

### Basic Examples

The Wiener restore of a scale blur.

```ts
imageDeconvolve(
  [
    [2, 4],
    [6, 8],
  ],
  [[2]],
  { lambda: 0 }
); // => [[1,2],[3,4]]
```

## See Also

[`deconvwnr`](../d-e/deconvwnr.md), [`deconvreg`](../d-e/deconvreg.md), and [`deconvlucy`](../d-e/deconvlucy.md) document each engine.
