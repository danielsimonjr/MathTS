# findPeaksCwt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/peak-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/peak-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
findPeaksCwt(x: SignalInput, widths: number | SignalInput, opts?: FindPeaksCwtOptions): number[]
```

**See Also:** [`argrelextrema`](../a/argrelextrema.md) · [`argrelmax`](../a/argrelmax.md) · [`argrelmin`](../a/argrelmin.md) · [`peakProminences`](../p-1/peakProminences.md) · [`refinepeaks`](../r-1/refinepeaks.md)
<!-- END GENERATED -->

Peaks of a noisy signal by the continuous wavelet transform.

## Details

- `findPeaksCwt(x, widths, opts?)` keeps the relative maxima that show at enough of the given wavelet widths, with a sufficient signal-to-noise ratio (SciPy `find_peaks_cwt`).
- A single number `widths` is one width; an array sweeps over all of them.

## Examples

### Basic Examples

```ts
findPeaksCwt([0, 1, 3, 1, 0, 1, 3, 1, 0], 1); // => [2, 6]
```

## See Also

[`findPeaks`](findPeaks.md) works without noise suppression.
