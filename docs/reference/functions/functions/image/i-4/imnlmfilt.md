# imnlmfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/edge-preserving.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/edge-preserving.ts)

**Surfaces:** functions export

**Usage**

```ts
imnlmfilt(image: Image2D, options?: ImnlmfiltOptions): Image2D
imnlmfilt(image: Image3D, options?: ImnlmfiltOptions): Image3D
imnlmfilt(image: Image2D | Image3D, options: ImnlmfiltOptions = {}): Image2D | Image3D
```

**See Also:** [`imbilatfilt`](../i-3/imbilatfilt.md) · [`imguidedfilter`](imguidedfilter.md)
<!-- END GENERATED -->

Non-local means denoising (Buades, Coll & Morel 2005, MATLAB `imnlmfilt`).

## Details

- `imnlmfilt(image, options?)` averages pixels weighted by patch similarity, with `degreeOfSmoothing` setting the filter strength; runs in `O(S^2 * N)` via integral box sums, independent of the comparison window size.
- Options: `searchWindowSize` (default `21`) and `comparisonWindowSize` (default `5`), both positive odd integers; color images process per channel.
- A constant image returns unchanged.

## Examples

### Basic Examples

```ts
imnlmfilt([
  [5, 5],
  [5, 5],
]); // => [[5,5],[5,5]]
```

## See Also

[`imbilatfilt`](../i-3/imbilatfilt.md) and [`imguidedfilter`](imguidedfilter.md) are the simpler edge-preserving alternatives.
