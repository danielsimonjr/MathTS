# TimeSeriesAggregate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesAggregate(series: SeriesInput<number>, windowWidth: number, aggregator?: MergingStrategyName | MergingFunctionSpec<number, number> | ((values: readonly number[]) => number), opts?: TimeSeriesAggregateOptions): TimeSeriesData<number>
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md)
<!-- END GENERATED -->

Aggregates a series over fixed-width time windows.

## Details

- `TimeSeriesAggregate(series, windowWidth, aggregator?, opts?)` buckets the series into windows of `windowWidth` (aligned to the earliest time unless `opts` shifts them) and merges each bucket's values with `aggregator` (a [`MergingFunction`](../i-p/MergingFunction.md) name, spec, or custom function; default `'mean'`), returning the new time series at the bucket anchors.

## Examples

### Basic Examples

```ts
const r = TimeSeriesAggregate([1, 2, 3, 4], 2);
[r.timestamps, r.values]; // => [[0, 2], [1.5, 3.5]]
```

## See Also

[`MovingMap`](../i-p/MovingMap.md) transforms per overlapping window.
