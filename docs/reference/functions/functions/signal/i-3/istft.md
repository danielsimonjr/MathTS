# istft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/spectral-peaks.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/spectral-peaks.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
istft(S: { re: NativeMatrixInput<number[][]>; im: NativeMatrixInput<number[][]> }, opts?: StftOptions): number[]
```

**See Also:** [`coherence`](../c-2/coherence.md) · [`csd`](../c-2/csd.md) · [`findPeaks`](../f-1/findPeaks.md) · [`peakWidths`](../p-1/peakWidths.md) · [`stft`](../s-2/stft.md)
<!-- END GENERATED -->

Inverse short-time Fourier transform.

## Details

- `istft(S, opts?)` inverse-transforms each frame back to `nperseg` samples with the exact DFT, re-windows it and accumulates with COLA normalization, matching `scipy.signal.istft`.
- `S` is the `{ re, im }` of `stft`; the frame width must equal the bin count of the options, and the inverse uses the overlap of `noverlap` (default half of `nperseg`).
- A window that fails the COLA constraint leaves a normalization error in the reconstruction; `checkNOLA` tests it.

## Examples

### Basic Examples

```ts
const S = stft([1, 2, 3, 4], { nperseg: 2, noverlap: 0, onesided: false, window: 'rectangular' });
istft(S, { nperseg: 2, noverlap: 0, onesided: false, window: 'rectangular' }); // => [1, 2, 3, 4]
```

## See Also

[`stft`](../s-2/stft.md) is the forward transform, and [`checkNOLA`](../c-1/checkNOLA.md) tests the window.
