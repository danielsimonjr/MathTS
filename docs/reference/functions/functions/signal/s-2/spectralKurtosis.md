# spectralKurtosis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/spectral-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/spectral-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
spectralKurtosis(x: unknown, f: number | SignalInput, opts?: SpectralShapeOptions): SpectralKurtosisResult
```

**See Also:** [`instbw`](../i-3/instbw.md) · [`instfreq`](../i-3/instfreq.md) · [`spectralCrest`](spectralCrest.md) · [`spectralEntropy`](spectralEntropy.md) · [`spectralFlatness`](spectralFlatness.md) · [`spectralSkewness`](spectralSkewness.md)
<!-- END GENERATED -->

Spectral kurtosis.

## Details

- `spectralKurtosis(x, f, opts?)` returns `{ kurtosis, spread, centroid }`: the fourth standardized moment of the spectrum about its centroid, per frame (MATLAB `spectralKurtosis`).

## Examples

### Basic Examples

```ts
spectralKurtosis([1, 2, 3], [0, 1, 2]).kurtosis; // => [2.04]
```

## See Also

[`spectralSkewness`](spectralSkewness.md) is the third moment.
