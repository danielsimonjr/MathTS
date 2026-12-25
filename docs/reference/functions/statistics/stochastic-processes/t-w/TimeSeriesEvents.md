# TimeSeriesEvents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesEvents<V = number>(series: SeriesInput<V>, criterion: ((value: V, time: number, index: number) => boolean) | TimeSeriesEventThreshold, transformFn?: (value: V, time: number) => V): EventSeriesData<V>
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md)
<!-- END GENERATED -->

Extracts an event series from the observations passing a criterion.

## Details

- `TimeSeriesEvents(series, criterion, transformFn?)` selects the observations where `criterion(value, time, index)` holds (or the threshold-object form `TimeSeriesEventThreshold`) and returns the `EventSeriesData` of the selected (optionally transformed) values at their times.

## Examples

### Basic Examples

```ts
const r = TimeSeriesEvents([1, 5, 2, 9], (v) => v > 4);
[r.timestamps, r.values]; // => [[1, 3], [5, 9]]
```

## See Also

[`TimeSeriesAggregate`](TimeSeriesAggregate.md) reduces every window instead of selecting events.
