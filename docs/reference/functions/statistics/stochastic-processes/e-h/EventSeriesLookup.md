# EventSeriesLookup

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
EventSeriesLookup<V = number>(series: SeriesInput<V>, queryTime: number | Date | string, opts?: EventSeriesLookupOptions<V>): V | readonly [number, V] | undefined
EventSeriesLookup<V = number>(series: SeriesInput<V>, queryTimes: readonly (number | Date | string)[], opts?: EventSeriesLookupOptions<V>): (V | readonly [number, V] | undefined)[]
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](EventSeriesAccumulate.md) · [`EventSeriesQ`](EventSeriesQ.md) · [`FindAstroEvent`](FindAstroEvent.md) · [`HolidayCalendar`](HolidayCalendar.md) · [`MergingFunction`](../i-p/MergingFunction.md)
<!-- END GENERATED -->

Looks up the nearest event of a series at a query time.

## Details

- `EventSeriesLookup(series, queryTime, opts?)` returns the value at or nearest before the query time (the value, or the `[timestamp, value]` pair under `opts.includeTime`), or `undefined` when the series starts later; `EventSeriesLookup(series, queryTimes)` returns the list per query time. `opts` follows `EventSeriesLookupOptions` (`includeTime`, interpolation policy).

## Examples

### Basic Examples

```ts
EventSeriesLookup([1, 2, 3], 0); // => 1
EventSeriesLookup(
  [
    [1, 5],
    [2, 7],
  ],
  2
); // => 7
```

## See Also

[`EventSeriesAccumulate`](EventSeriesAccumulate.md) builds the series this reads.
