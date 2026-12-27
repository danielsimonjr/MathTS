# TimeSeriesMap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesMap<V, W>(f: (value: V) => W, series: TemporalData<V>): TemporalData<W>
TimeSeriesMap<V, W>(f: (value: V) => W, series: Exclude<SeriesInput<V>, TemporalData<V>>): TimedSeriesData<W>
```

**See Also:** [`TimeSeriesMapThread`](TimeSeriesMapThread.md) · [`TimeSeriesQ`](TimeSeriesQ.md) · [`TimeSeriesRescale`](TimeSeriesRescale.md) · [`TimeSeriesShift`](TimeSeriesShift.md) · [`TimeSeriesThread`](TimeSeriesThread.md) · [`TimeSeriesWindow`](TimeSeriesWindow.md)
<!-- END GENERATED -->

Applies a function to every value of a series; the times do not change.

## Details

- `TimeSeriesMap(f, series)` accepts a time series, event series, `[time, value]` pair list, value list or ensemble and returns a new frozen series of the same kind.
- A plain value list gets the times `0, 1, 2, ...`; an ensemble is transformed path by path.
- `f` must be a function of one value.

## Examples

### Basic Examples

```ts
TimeSeriesMap((x) => x * x, [1, 2, 3]).path; // => [[0, 1], [1, 4], [2, 9]]
```

## See Also

[`TimeSeriesMapThread`](TimeSeriesMapThread.md) passes the time as well, and [`TimeSeriesThread`](TimeSeriesThread.md) combines several series.
