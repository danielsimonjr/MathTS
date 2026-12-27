# EventSeriesAccumulate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
EventSeriesAccumulate(series: SeriesInput<number>, reducer?: (accumulator: number, current: number, timestamp: number) => number): EventSeriesData<number>
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesLookup`](EventSeriesLookup.md) · [`EventSeriesQ`](EventSeriesQ.md) · [`FindAstroEvent`](FindAstroEvent.md) · [`HolidayCalendar`](HolidayCalendar.md) · [`MergingFunction`](../i-p/MergingFunction.md)
<!-- END GENERATED -->

Running reduction of an event series into a new event series.

## Details

- `EventSeriesAccumulate(series, reducer?)` folds the observations into running values with `reducer(accumulator, current, timestamp)` (default the sum) and returns the new `EventSeriesData` at the same timestamps.

## Examples

### Basic Examples

```ts
EventSeriesAccumulate([1, 2, 3]).values; // => [1, 3, 6]
EventSeriesAccumulate([1, 2, 3], (a, b) => a * b).values; // => [1, 2, 6]
```

## See Also

[`EventSeriesLookup`](EventSeriesLookup.md) reads the accumulated series back at a time.
