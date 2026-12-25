# spectralFlatness

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/spectral-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/spectral-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
spectralFlatness(x: unknown, f: number | SignalInput, opts?: SpectralShapeOptions): SpectralFlatnessResult
```

**See Also:** [`instbw`](../i-3/instbw.md) · [`instfreq`](../i-3/instfreq.md) · [`spectralCrest`](spectralCrest.md) · [`spectralEntropy`](spectralEntropy.md) · [`spectralKurtosis`](spectralKurtosis.md) · [`spectralSkewness`](spectralSkewness.md)
<!-- END GENERATED -->

Spectral flatness.

## Details

- `spectralFlatness(x, f, opts?)` returns `{ flatness, spread, centroid }`: the geometric mean of the spectrum over its arithmetic mean, per frame (MATLAB `spectralFlatness`).
- A flat spectrum gives 1 and a single line gives 0.

## Examples

### Basic Examples

```ts
spectralFlatness([1, 2, 3], [0, 1, 2]).flatness; // => [0.9085602964160697]
```

## See Also

[`spectralEntropy`](spectralEntropy.md) normalizes the same impression by the log of the bin count.
