# imguidedfilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/edge-preserving.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/edge-preserving.ts)

**Surfaces:** functions export

**Usage**

```ts
imguidedfilter(image: Image2D, guidance?: Image2D, options?: ImguidedfilterOptions): Image2D
imguidedfilter(image: Image3D, guidance?: Image2D | Image3D, options?: ImguidedfilterOptions): Image3D
imguidedfilter(image: Image2D | Image3D, guidance?: Image2D | Image3D, options: ImguidedfilterOptions = {}): Image2D | Image3D
```

**See Also:** [`imbilatfilt`](../i-3/imbilatfilt.md) · [`imnlmfilt`](imnlmfilt.md)
<!-- END GENERATED -->

Guided image filter (He, Sun & Tang 2013, MATLAB `imguidedfilter`).

## Details

- `imguidedfilter(image, guidance?, options?)` runs the He-Sun-Tang guided box-mean system in O(N) time independent of window size; self-guided when `guidance` is omitted.
- `options.neighborhoodSize` (default `[5, 5]`) must be odd in each axis; `options.degreeOfSmoothing` is the regularization epsilon (default built into the implementation — small values track the guidance, larger flatten toward the mean).
- Grayscale and color images work; a color image guides per channel.

## Examples

### Basic Examples

Self-guided smoothing of a 2x2.

```ts
imguidedfilter([
  [1, 2],
  [3, 4],
]); // => [[1.10046511627907,2.0334883720930232],[2.9665116279069768,3.8995348837209303]]
```

### Options

A constant guidance flattens the output toward the local guidance mean.

```ts
imguidedfilter(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 1],
    [1, 1],
  ],
  { neighborhoodSize: [3, 3], degreeOfSmoothing: 0.01 }
); // => [[2.333333333333333,2.4444444444444438],[2.5555555555555545,2.6666666666666656]]
```

## See Also

[`imbilatfilt`](../i-3/imbilatfilt.md) weights explicitly by amplitude, and [`imnlmfilt`](imnlmfilt.md) is patch-based.
