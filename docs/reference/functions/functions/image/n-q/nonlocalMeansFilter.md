# nonlocalMeansFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/wolfram-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/wolfram-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
nonlocalMeansFilter<T extends RasterImage>(image: T, radius: number = 2, noise?: number, options: NonlocalMeansOptions = {}): T
```

**See Also:** [`blur`](../b-1/blur.md) · [`brightnessEqualize`](../b-1/brightnessEqualize.md) · [`curvatureFlowFilter`](../c/curvatureFlowFilter.md) · [`fourierDCTFilter`](../f/fourierDCTFilter.md) · [`gaborFilter`](../g/gaborFilter.md) · [`gradientOrientationFilter`](../g/gradientOrientationFilter.md) · [`histogramTransform`](../h/histogramTransform.md) · [`imageDeconvolve`](../i-1/imageDeconvolve.md)
<!-- END GENERATED -->

Non-local means with Wolfram defaults (Wolfram `NonlocalMeansFilter`).

## Details

- `nonlocalMeansFilter(image, radius?, noise?, options?)` runs patch-similarity averaging over `options.searchRadius` (default `10`) with comparison window `2 * radius + 1` (default radius `2`).

## Examples

### Basic Examples

The output keeps the input size.

```ts
nonlocalMeansFilter([[0.2, 0.8]], 1).length; // => 1
```

## See Also

[`imnlmfilt`](../i-4/imnlmfilt.md) is the MATLAB surface.
