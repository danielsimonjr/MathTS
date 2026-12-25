# sharpen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/wolfram-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/wolfram-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
sharpen<T extends RasterImage>(image: T, radius: number = 2, amount: number = 1): T
```

**See Also:** [`blur`](../b-1/blur.md) · [`brightnessEqualize`](../b-1/brightnessEqualize.md) · [`curvatureFlowFilter`](../c/curvatureFlowFilter.md) · [`fourierDCTFilter`](../f/fourierDCTFilter.md) · [`gaborFilter`](../g/gaborFilter.md) · [`gradientOrientationFilter`](../g/gradientOrientationFilter.md) · [`histogramTransform`](../h/histogramTransform.md) · [`imageDeconvolve`](../i-1/imageDeconvolve.md)
<!-- END GENERATED -->

Unsharp sharpening (Wolfram `Sharpen`).

## Details

- `sharpen(image, radius?, amount?)` computes `v + amount * (v - blur(v, radius))` per plane (defaults radius `2`, amount `1`); radius 0 is the identity.

## Examples

### Basic Examples

```ts
sharpen([[0.5]], 0); // => [[0.5]]
```

## See Also

[`blur`](../b-1/blur.md) is the smoothing partner, and [`imsharpen`](../i-5/imsharpen.md) is the MATLAB surface.
