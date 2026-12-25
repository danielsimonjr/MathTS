# spectralSkewness

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/spectral-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/spectral-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
spectralSkewness(x: unknown, f: number | SignalInput, opts?: SpectralShapeOptions): SpectralSkewnessResult
```

**See Also:** [`instbw`](../i-3/instbw.md) · [`instfreq`](../i-3/instfreq.md) · [`spectralCrest`](spectralCrest.md) · [`spectralEntropy`](spectralEntropy.md) · [`spectralFlatness`](spectralFlatness.md) · [`spectralKurtosis`](spectralKurtosis.md)
<!-- END GENERATED -->

Spectral skewness.

## Details

- `spectralSkewness(x, f, opts?)` returns `{ skewness, spread, centroid }`: the third standardized moment of the spectrum about its centroid, per frame (MATLAB `spectralSkewness`).

## Examples

### Basic Examples

```ts
spectralSkewness([1, 2, 3], [0, 1, 2]).skewness; // => [-0.6260990336999411]
```

## See Also

[`spectralKurtosis`](spectralKurtosis.md) is the fourth moment of the same spectrum.
