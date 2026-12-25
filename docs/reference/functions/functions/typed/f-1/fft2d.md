# fft2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/spectral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/spectral.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fft2d(xInput: NativeMatrixInput<number[][]>): { real: number[][]; imag: number[][]; }
```

**See Also:** [`fft2dAsync`](fft2dAsync.md) · [`fourier`](fourier.md) · [`hilbertTransform`](../h-3/hilbertTransform.md) · [`invFourier`](../i-1/invFourier.md) · [`periodogram`](../p-1/periodogram.md) · [`spectrogram`](../s-2/spectrogram.md)
<!-- END GENERATED -->

2-D FFT of a matrix by row then column passes, at the shape of the input.

## Details

- `x` — Matrix input; each axis transforms at its own length (Bluestein when not a power of two), no zero-padding.
- Returns `{ real, imag }` matrices.

## Examples

### Basic Examples

```ts
const s = fft2d([
  [1, 2],
  [3, 4],
]);
s.real[0][0]; // => 10
```

## See Also

[`fft2dAsync`](fft2dAsync.md) adds the GPU tier.
