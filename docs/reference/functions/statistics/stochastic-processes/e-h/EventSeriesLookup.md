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
