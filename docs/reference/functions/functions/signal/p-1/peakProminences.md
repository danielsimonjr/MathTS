# peakProminences

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/peak-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/peak-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
peakProminences(x: SignalInput, peaks: SignalInput, wlen?: number): PeakProminencesResult
```

**See Also:** [`argrelextrema`](../a/argrelextrema.md) · [`argrelmax`](../a/argrelmax.md) · [`argrelmin`](../a/argrelmin.md) · [`findPeaksCwt`](../f-1/findPeaksCwt.md) · [`refinepeaks`](../r-1/refinepeaks.md)
<!-- END GENERATED -->

Prominence and bases of each peak.

## Details

- `peakProminences(x, peaks, wlen?)` returns `{ prominences, leftBases, rightBases }`: how far the signal must fall on each side before it rises above the peak (SciPy `peak_prominences`).
- `wlen` is the search window (default: the whole signal); it is rounded up to an odd number.
- A peak that is not above its neighbours gives prominence 0.

## Examples

### Basic Examples

```ts
peakProminences([0, 3, 1, 4, 0], [1, 3]).prominences; // => [2, 4]
```

## See Also

[`peakWidths`](peakWidths.md) uses the bases to cut the peak, and [`findPeaks`](../f-1/findPeaks.md) computes the prominence in its filters.
