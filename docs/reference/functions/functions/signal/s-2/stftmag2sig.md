# stftmag2sig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
stftmag2sig(mag: unknown, opts?: StftMag2SigOptions): StftMag2SigResult
```

**See Also:** [`cpt`](../c-2/cpt.md) · [`emd`](../e/emd.md) · [`fsst`](../f-3/fsst.md) · [`hht`](../g-h/hht.md) · [`icpt`](../i-1/icpt.md) · [`ifsst`](../i-1/ifsst.md) · [`pspectrum`](../p-2/pspectrum.md) · [`vmd`](../u-v/vmd.md)
<!-- END GENERATED -->

Signal of a magnitude spectrogram by the Griffin–Lim algorithm.

## Details

- `stftmag2sig(mag, opts?)` reconstructs a time-domain signal from the magnitude matrix `[frame][bin]`, iterating STFT and inverse STFT while a rescaled target magnitude replaces the phase each step.
- The options are the STFT options plus `maxIterations` (default 60) and `tolerance` (relative magnitude error, default `1e-6`).
- The result is `{ signal, iterations, error }`.
- The magnitude and the STFT options must describe the same transform, or the reconstruction error stays high.

## Examples

### Basic Examples

```ts
const s = stftmag2sig([[1], [1]], {
  nperseg: 1,
  noverlap: 0,
  window: 'rectangular',
  maxIterations: 1,
});
s.signal; // => [1, 1]
```

## See Also

[`stft`](stft.md) makes the magnitude matrix, and [`istft`](../i-3/istft.md) inverts a full complex STFT.
