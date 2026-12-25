# spectralCrest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/spectral-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/spectral-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
spectralCrest(x: unknown, f: number | SignalInput, opts?: SpectralShapeOptions): SpectralCrestResult
```

**See Also:** [`instbw`](../i-3/instbw.md) · [`instfreq`](../i-3/instfreq.md) · [`spectralEntropy`](spectralEntropy.md) · [`spectralFlatness`](spectralFlatness.md) · [`spectralKurtosis`](spectralKurtosis.md) · [`spectralSkewness`](spectralSkewness.md)
<!-- END GENERATED -->

Spectral crest.

## Details

- `spectralCrest(x, f, opts?)` returns `{ crest, spread, centroid }`: the maximum of the spectrum over its mean, per frame (MATLAB `spectralCrest`).
- A number `f` is the sample rate of the frequencies it derives, an array the frequency vector; the options `window`, `nperseg`, `fs`, `frequencyLimits`, `scale` or a plain spectrum input reshape the estimate.

## Examples

### Basic Examples

```ts
spectralCrest([1, 2, 3], [0, 1, 2]).crest; // => [1.5]
```

## See Also

[`spectralFlatness`](spectralFlatness.md) is the geometric-to-arithmetic measure of the same spectrum.
