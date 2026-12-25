# instbw

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/spectral-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/spectral-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
instbw(x: SignalInput | TimeFrequencyDistribution, opts?: InstbwOptions): InstbwResult
```

**See Also:** [`instfreq`](instfreq.md) · [`spectralCrest`](../s-2/spectralCrest.md) · [`spectralEntropy`](../s-2/spectralEntropy.md) · [`spectralFlatness`](../s-2/spectralFlatness.md) · [`spectralKurtosis`](../s-2/spectralKurtosis.md) · [`spectralSkewness`](../s-2/spectralSkewness.md)
<!-- END GENERATED -->

Instantaneous bandwidth.

## Details

- `instbw(x, opts?)` returns `{ bandwidth, times }`: the standard deviation of the frequency in each frame of the spectrogram, times `scaleFactor` (default 1), matching MATLAB `instbw`.
- Options: `fs` and `frequencyLimits`.

## Examples

### Basic Examples

```ts
instbw([0, 1, 0, -1], { fs: 8 }).bandwidth; // => [0]
```

## See Also

[`instfreq`](instfreq.md) is the mean of the same distribution.
