# spectralEntropy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/spectral-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/spectral-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
spectralEntropy(x: unknown, f: number | SignalInput, opts?: SpectralShapeOptions): number[]
```

**See Also:** [`instbw`](../i-3/instbw.md) · [`instfreq`](../i-3/instfreq.md) · [`spectralCrest`](spectralCrest.md) · [`spectralFlatness`](spectralFlatness.md) · [`spectralKurtosis`](spectralKurtosis.md) · [`spectralSkewness`](spectralSkewness.md)
<!-- END GENERATED -->

Spectral entropy.

## Details

- `spectralEntropy(x, f, opts?)` computes `-Σ p ln p / ln(n)` with the spectrum scaled to the sum 1 over its `n` bins, per frame (MATLAB `spectralEntropy`).
- It is 1 for a flat spectrum and 0 for a single line; the `window`, `nperseg` and `frequencyLimits` options frame the spectrum as for the other spectral moments.

## Examples

### Basic Examples

```ts
spectralEntropy([1, 2, 3], [0, 1, 2]); // => [0.9206198357143052]
```

## See Also

[`spectralFlatness`](spectralFlatness.md) is the unnormalized measure.
