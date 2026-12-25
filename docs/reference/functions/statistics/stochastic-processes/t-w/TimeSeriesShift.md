# TimeSeriesShift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesShift<V>(series: TemporalData<V>, shift: number): TemporalData<V>
TimeSeriesShift<V>(series: Exclude<SeriesInput<V>, TemporalData<V>>, shift: number): TimedSeriesData<V>
```

**See Also:** [`TimeSeriesMap`](TimeSeriesMap.md) · [`TimeSeriesMapThread`](TimeSeriesMapThread.md) · [`TimeSeriesQ`](TimeSeriesQ.md) · [`TimeSeriesRescale`](TimeSeriesRescale.md) · [`TimeSeriesThread`](TimeSeriesThread.md) · [`TimeSeriesWindow`](TimeSeriesWindow.md)
<!-- END GENERATED -->

Adds a shift to every time of a series.

## Details

- `TimeSeriesShift(series, shift)` matches Wolfram `TimeSeriesShift`: the new times are `time + shift`, so a positive shift moves the series to later times.
- `shift` must be a finite number (in the unit of the times, milliseconds for date series); the values and the kind do not change.

## Examples

### Basic Examples

```ts
TimeSeriesShift([5, 6], 10).timestamps; // => [10, 11]
```

## See Also

[`TimeSeriesRescale`](TimeSeriesRescale.md) changes the time span instead of moving it.
