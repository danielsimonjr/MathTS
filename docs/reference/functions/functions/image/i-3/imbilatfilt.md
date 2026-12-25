# imbilatfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/edge-preserving.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/edge-preserving.ts)

**Surfaces:** functions export

**Usage**

```ts
imbilatfilt(image: Image2D, degreeOfSmoothing?: number, spatialSigma?: number, options?: ImbilatfiltOptions): Image2D
imbilatfilt(image: Image3D, degreeOfSmoothing?: number, spatialSigma?: number, options?: ImbilatfiltOptions): Image3D
imbilatfilt(image: Image2D | Image3D, degreeOfSmoothing?: number, spatialSigma: number = 1, options: ImbilatfiltOptions = {}): Image2D | Image3D
```

**See Also:** [`imguidedfilter`](../i-4/imguidedfilter.md) · [`imnlmfilt`](../i-4/imnlmfilt.md)
<!-- END GENERATED -->

Edge-preserving bilateral filter (MATLAB `imbilatfilt`).

## Details

- `imbilatfilt(image, degreeOfSmoothing?, spatialSigma?, options?)` weights each neighbour by `exp(-dist^2 / (2 * spatialSigma^2)) * exp(-diff^2 / (2 * degreeOfSmoothing))`; `degreeOfSmoothing` is the range-kernel variance (MATLAB's convention), defaulting to `0.01 * dynamicRange^2`.
- `spatialSigma` (default `1`) sets the spatial Gaussian; `options.neighborhoodSize` is a positive odd integer (default `2 * ceil(2 * spatialSigma) + 1`) and `options.padding` a fill or mode name (default `'replicate'`).
- Works on 2-D grayscale and `H x W x C` color images.

## Examples

### Basic Examples

A flat image returns unchanged (to float rounding).

```ts
imbilatfilt([
  [5, 5],
  [5, 5],
]); // => [[5,5],[5,5]]
```

A strong step edge survives a small smoothing degree.

```ts
imbilatfilt(
  [
    [0, 0],
    [0, 9],
  ],
  0.01,
  1
); // => [[0,0],[0,9]]
```

## See Also

[`imguidedfilter`](../i-4/imguidedfilter.md) is the O(N) guided alternative, and [`imnlmfilt`](../i-4/imnlmfilt.md) denoises by patch similarity.
