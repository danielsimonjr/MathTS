# refinepeaks

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/peak-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/peak-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
refinepeaks(y: SignalInput, peaks: SignalInput, opts?: RefinepeaksOptions): RefinepeaksResult
```

**See Also:** [`argrelextrema`](../a/argrelextrema.md) · [`argrelmax`](../a/argrelmax.md) · [`argrelmin`](../a/argrelmin.md) · [`findPeaksCwt`](../f-1/findPeaksCwt.md) · [`peakProminences`](../p-1/peakProminences.md)
<!-- END GENERATED -->

Refined location and height of peaks.

## Details

- `refinepeaks(y, peaks, opts?)` fits a parabola through the samples around each peak and returns `{ locations, heights }`: the refined position and height between the samples (MATLAB `refinepeaks`).

## Examples

### Basic Examples

```ts
refinepeaks([0, 3, 3.5, 1], [2]); // => { heights: [3.6666666666666665], locations: [1.6666666666666667] }
```

## See Also

[`peakProminences`](../p-1/peakProminences.md) measures the prominence of the same peaks.
