# csd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/spectral-peaks.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/spectral-peaks.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
csd(inputX: SampleInput, inputY: SampleInput, opts?: CsdOptions): { frequencies: number[]; power: number[]; }
```

**See Also:** [`coherence`](coherence.md) · [`findPeaks`](../f-1/findPeaks.md) · [`istft`](../i-3/istft.md) · [`peakWidths`](../p-1/peakWidths.md) · [`stft`](../s-2/stft.md)
<!-- END GENERATED -->

Cross-spectral density of two signals.

## Details

- `csd(x, y, opts?)` averages `X · conj(Y)` over Welch segments, matching `scipy.signal.csd`.
- Every segment takes an exact `nperseg`-point DFT, the bins between DC and Nyquist double, and the result is `{ power, frequencies }`.
- The MATLAB convention under `cpsd` is the complex conjugate of this one.

## Examples

### Basic Examples

```ts
csd([1, 2, 1, 2], [1, 2, 1, 2]).power.length; // => 3
```

## See Also

[`pwelch`](../p-2/pwelch.md) averages the power, and [`coherence`](coherence.md) normalizes the result.
