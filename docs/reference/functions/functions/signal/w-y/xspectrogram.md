# xspectrogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
xspectrogram(x: unknown, y: unknown, opts?: StftOptions): XspectrogramResult
```

**See Also:** [`cpt`](../c-2/cpt.md) · [`emd`](../e/emd.md) · [`fsst`](../f-3/fsst.md) · [`hht`](../g-h/hht.md) · [`icpt`](../i-1/icpt.md) · [`ifsst`](../i-1/ifsst.md) · [`pspectrum`](../p-2/pspectrum.md) · [`stftmag2sig`](../s-2/stftmag2sig.md)
<!-- END GENERATED -->

Cross-spectrogram of two signals.

## Details

- `xspectrogram(x, y, opts?)` multiplies the STFT of `x` by the conjugate STFT of `y` across windowed frames and returns `{ re, im, magnitude, frequencies, times }`.
- `x` and `y` must be 1-D real signals of the same length.
- The options are the STFT options `nperseg`, `noverlap`, `window`, `nfft`, `fs`, `onesided` and `periodic` (default `true` here); `nperseg` defaults to `min(256, n)` and `noverlap` to half of it.
- The time-frequency product `S_x · conj(S_y)` is large where both signals share a component, so it localizes a common frequency.

## Examples

### Basic Examples

```ts
const s = xspectrogram([0, 1, 0, -1], [0, 1, 0, -1], { nperseg: 2, noverlap: 0 });
s.re; // => [[1, 1], [1, 1]]
```

## See Also

[`stft`](../s-2/stft.md) is the transform of one signal, and [`wvd`](wvd.md) is the bilinear form of it.
