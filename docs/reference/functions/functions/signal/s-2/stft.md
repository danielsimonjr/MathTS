# stft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/spectral-peaks.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/spectral-peaks.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
stft(inputX: SampleInput, opts?: StftOptions): StftResult
```

**See Also:** [`coherence`](../c-2/coherence.md) · [`csd`](../c-2/csd.md) · [`findPeaks`](../f-1/findPeaks.md) · [`istft`](../i-3/istft.md) · [`peakWidths`](../p-1/peakWidths.md)
<!-- END GENERATED -->

Short-time Fourier transform.

## Details

- `stft(x, opts?)` windows overlapping frames of `nperseg` samples and transforms each with an exact `nfft`-point DFT (radix-2 for powers of two, Bluestein chirp-z otherwise), matching `scipy.signal.stft`.
- An empty signal returns no frames; the result is `{ re, im }`, each `[frame][bin]`.
- Options: `nperseg` (default `min(256, x.length)`), `noverlap` (default half of `nperseg`), `window`, `periodic` (default `false`), `nfft` (default `nperseg`), `boundary`, `padded`, `onesided` (default `false`), `scaling` (`'none'` default, or `'psd'`) and `fs`.

## Examples

### Basic Examples

```ts
stft([1, 0, 0, 0], { nperseg: 2, noverlap: 0, onesided: false, window: 'rectangular' }).re; // => [[1, 1], [0, 0]]
```

## See Also

[`istft`](../i-3/istft.md) inverts it with overlap-add, and [`xspectrogram`](../w-y/xspectrogram.md) crosses two of them.
