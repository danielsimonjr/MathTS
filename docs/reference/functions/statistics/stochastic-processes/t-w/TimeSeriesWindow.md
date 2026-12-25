# TimeSeriesWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesWindow<V>(series: TemporalData<V>, window: readonly [TimeBound, TimeBound] | TimeObservationWindowSpec | WindowDaySpec, options?: TimeSeriesWindowOptions): TemporalData<V>
TimeSeriesWindow<V>(series: Exclude<SeriesInput<V>, TemporalData<V>>, window: readonly [TimeBound, TimeBound] | TimeObservationWindowSpec | WindowDaySpec, options?: TimeSeriesWindowOptions): TimedSeriesData<V>
```

**See Also:** [`TimeSeriesMap`](TimeSeriesMap.md) · [`TimeSeriesMapThread`](TimeSeriesMapThread.md) · [`TimeSeriesQ`](TimeSeriesQ.md) · [`TimeSeriesRescale`](TimeSeriesRescale.md) · [`TimeSeriesShift`](TimeSeriesShift.md) · [`TimeSeriesThread`](TimeSeriesThread.md)
<!-- END GENERATED -->

Cuts a series to the observations inside a time window.

## Details

- `TimeSeriesWindow(series, window, options?)` matches Wolfram `TimeSeriesWindow`: `window` is a `[tmin, tmax]` pair (or a day/window spec object) and only observations inside it are kept.
- With `options.includeWindowTimes` (a boolean or a `[lo, hi]` pair, default `false`), the window bounds themselves are resampled into the result and reported; `options.resamplingMethod` selects how a time series is read at them.
- Time series interpolate at the bounds; an event series keeps to its own observations. The values outside the window are dropped.

## Examples

### Basic Examples

```ts
TimeSeriesWindow([10, 11, 12, 13], [1, 2]).values; // => [11, 12]
TimeSeriesWindow([10, 20], [0.5, 1], { includeWindowTimes: true }).path; // => [[0.5, 15], [1, 20]]
```

## See Also

[`TimeSeriesShift`](TimeSeriesShift.md) moves the whole series in time.
