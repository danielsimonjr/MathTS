# spectrogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/spectral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/spectral.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
spectrogram(samples: number[], options?: SpectrogramOptions | undefined): SpectrogramResult
spectrogram(samples: VectorMatrix, options?: SpectrogramOptions | undefined): SpectrogramResult
```

**See Also:** [`fft2d`](../f-1/fft2d.md) · [`fft2dAsync`](../f-1/fft2dAsync.md) · [`fourier`](../f-1/fourier.md) · [`hilbertTransform`](../h-3/hilbertTransform.md) · [`invFourier`](../i-1/invFourier.md) · [`periodogram`](../p-1/periodogram.md)
<!-- END GENERATED -->

Spectrogram by short-time Fourier transform of windowed frames.

## Details

- `samples` — Signal.
- `options` — `{ windowSize, hopSize, nfft }`; defaulted windows are 256 clamped to the signal, hop half the window.
- Each frame is an independent FFT, zero-padded to `nfft`; the result carries the PSD and frequencies.

## Examples

### Basic Examples

```ts
spectrogram([1, 2, 3]).magnitude.length; // => 1
```

## See Also

[`welchPSD`](../w-z/welchPSD.md) averages instead of imaging.
