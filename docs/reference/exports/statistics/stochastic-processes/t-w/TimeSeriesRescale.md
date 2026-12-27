# TimeSeriesRescale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesRescale<V>(series: TemporalData<V>, range: readonly [TimeBound, TimeBound]): TemporalData<V>
TimeSeriesRescale<V>(series: Exclude<SeriesInput<V>, TemporalData<V>>, range: readonly [TimeBound, TimeBound]): TimedSeriesData<V>
```

**See Also:** [`TimeSeriesMap`](TimeSeriesMap.md) · [`TimeSeriesMapThread`](TimeSeriesMapThread.md) · [`TimeSeriesQ`](TimeSeriesQ.md) · [`TimeSeriesShift`](TimeSeriesShift.md) · [`TimeSeriesThread`](TimeSeriesThread.md) · [`TimeSeriesWindow`](TimeSeriesWindow.md)
<!-- END GENERATED -->

Maps the times of a series linearly onto a new first-and-last range.

## Details

- `TimeSeriesRescale(series, [tmin, tmax])` matches Wolfram `TimeSeriesRescale`: the first time becomes `tmin`, the last becomes `tmax`, the times between interpolate linearly, and the values do not change.
- A series whose times are all equal goes to `tmin`; `tmax` below `tmin` throws `RangeError`.
- Any input series form is accepted and the output keeps the kind.

## Examples

### Basic Examples

```ts
TimeSeriesRescale([7, 8, 9], [0, 1]).timestamps; // => [0, 0.5, 1]
```

## See Also

[`TimeSeriesShift`](TimeSeriesShift.md) moves times, and [`TimeSeriesWindow`](TimeSeriesWindow.md) selects a range.
