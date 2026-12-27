# EventSeriesQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
EventSeriesQ(x: unknown): x is EventSeriesData<unknown>
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](EventSeriesAccumulate.md) · [`EventSeriesLookup`](EventSeriesLookup.md) · [`FindAstroEvent`](FindAstroEvent.md) · [`HolidayCalendar`](HolidayCalendar.md) · [`MergingFunction`](../i-p/MergingFunction.md)
<!-- END GENERATED -->

Tests whether a value is a valid event-series object.

## Details

- `EventSeriesQ(x)` returns `true` exactly when `x` is an `EventSeries` object with matching finite, non-decreasing timestamps and one value per time; anything else (a plain array, a time series) is `false`, and the function never throws.

## Examples

### Basic Examples

```ts
EventSeriesQ(EventSeries([1, 2, 3])); // => true
EventSeriesQ(
  TimeSeries([
    [0, 1],
    [1, 2],
  ])
); // => false
```

## See Also

[`TimeSeriesQ`](../t-w/TimeSeriesQ.md) is the time-series counterpart.
