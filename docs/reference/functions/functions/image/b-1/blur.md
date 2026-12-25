# blur

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/wolfram-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/wolfram-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
blur<T extends RasterImage>(image: T, radius: number = 2, options: BlurOptions = {}): T
```

**See Also:** [`brightnessEqualize`](brightnessEqualize.md) · [`curvatureFlowFilter`](../c/curvatureFlowFilter.md) · [`fourierDCTFilter`](../f/fourierDCTFilter.md) · [`gaborFilter`](../g/gaborFilter.md) · [`gradientOrientationFilter`](../g/gradientOrientationFilter.md) · [`histogramTransform`](../h/histogramTransform.md) · [`imageDeconvolve`](../i-1/imageDeconvolve.md) · [`laplacianGaussianFilter`](../k-l/laplacianGaussianFilter.md)
<!-- END GENERATED -->

Gaussian or box blur (Wolfram `GaussianBlur`/`BoxBlur`).

## Details

- `blur(image, radius?, options?)` smooths per plane with a Gaussian of pixel-radius `radius` (default `2`), or a box average with `options.method: 'box'`.
- Radius 0 is the identity; colour images blur per plane.

## Examples

### Basic Examples

Radius 0 leaves the image alone.

```ts
blur(
  [
    [1, 0],
    [0, 1],
  ],
  0
); // => [[1,0],[0,1]]
```

## See Also

[`sharpen`](../s-v/sharpen.md) is the unsharp counterpart, and [`imgaussfilt`](../i-4/imgaussfilt.md) is the MATLAB surface.
