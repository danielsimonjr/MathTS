# instfreq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/spectral-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/spectral-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
instfreq(x: SignalInput | TimeFrequencyDistribution, opts?: InstfreqOptions): InstfreqResult
```

**See Also:** [`instbw`](instbw.md) · [`spectralCrest`](../s-2/spectralCrest.md) · [`spectralEntropy`](../s-2/spectralEntropy.md) · [`spectralFlatness`](../s-2/spectralFlatness.md) · [`spectralKurtosis`](../s-2/spectralKurtosis.md) · [`spectralSkewness`](../s-2/spectralSkewness.md)
<!-- END GENERATED -->

Instantaneous frequency.

## Details

- `instfreq(x, opts?)` returns `{ frequency, times }`, matching MATLAB `instfreq`.
- `method: 'tfmoment'` (default) gives the first conditional moment of the spectrogram, one value per frame; `'hilbert'` gives `fs / (2π)` times the difference of the unwrapped analytic-signal phase, one value fewer than the signal has samples, at the later sample of each pair.
- `fs`, `frequencyLimits`, `scaleFactor` and the time-frequency input (or a distribution such as the result of `wvd`) shape the estimate.

## Examples

### Basic Examples

```ts
instfreq([0, 1, 0, -1, 0, 1, 0, -1], { fs: 8 }).frequency; // => [2, 2, 2]
```

## See Also

[`instbw`](instbw.md) is the spread of the same distribution.
