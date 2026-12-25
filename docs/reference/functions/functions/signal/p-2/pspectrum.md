# pspectrum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
pspectrum(x: unknown, opts?: PspectrumOptions): PspectrumResult
```

**See Also:** [`cpt`](../c-2/cpt.md) · [`emd`](../e/emd.md) · [`fsst`](../f-3/fsst.md) · [`hht`](../g-h/hht.md) · [`icpt`](../i-1/icpt.md) · [`ifsst`](../i-1/ifsst.md) · [`stftmag2sig`](../s-2/stftmag2sig.md) · [`vmd`](../u-v/vmd.md)
<!-- END GENERATED -->

Power spectrum or spectrogram of a real signal.

## Details

- `pspectrum(x, opts?)` windows the signal (or each segment) with a Kaiser window and returns `{ power, frequencies, times? }` from the exact DFT.
- `type` is `'power'` (default: the one-sided power spectrum of the whole signal, `floor(nfft / 2) + 1` bins) or `'spectrogram'` (a matrix `[frame][freq]` with `times`).
- `leakage` in `[0, 1]` (default 0.5) sets the Kaiser `beta` of `40 · (1 - leakage)`: 0 is sharp, 1 is the flat window.
- `'spectrogram'` options: `segmentLength` (default `max(4, min(256, floor(n / 4)))`) and `overlapPercent` in `[0, 100)` (default 50).
- `fs` is the sampling frequency in Hz (default 1); `nfft` defaults to the next power of two at or above the segment length, or must be an integer at or above the signal length in `'power'` mode.

## Examples

### Basic Examples

```ts
const s = pspectrum([0, 1, 0, -1, 0, 1, 0, -1], { fs: 8 });
s.power.length; // => 5
s.frequencies[2]; // => 2
```

### Scope

```ts
const s = pspectrum([0, 1, 0, -1, 0, 1, 0, -1], { fs: 8 });
s.power[2]; // => 0.4701601260400571
```

## See Also

[`stft`](../s-2/stft.md) is the raw short-time transform, and [`wvd`](../w-y/wvd.md) is the unsmoothed distribution.
