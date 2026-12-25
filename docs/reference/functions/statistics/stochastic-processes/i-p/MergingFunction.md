# MergingFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
MergingFunction(spec?: 'mean' | 'sum' | 'min' | 'max' | 'median' | 'count'): MergingFunctionSpec<number, number>
MergingFunction<T = number>(spec: 'first' | 'last'): MergingFunctionSpec<T, T>
MergingFunction<T = number>(spec: 'list'): MergingFunctionSpec<T, readonly T[]>
MergingFunction<T = number, R = number>(spec: ((values: readonly T[]) => R) | MergingFunctionSpec<T, R>): MergingFunctionSpec<T, R>
MergingFunction<T = number, R = number>(spec?: MergingStrategyName | ((values: readonly T[]) => R) | MergingFunctionSpec<T, R>): MergingFunctionSpec<T, R>
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md)
<!-- END GENERATED -->
