# TimeSeriesInsert

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesInsert<V = number>(series: SeriesInput<V>, insertion: readonly [number | Date | string, V] | readonly (readonly [number | Date | string, V])[] | TimeSeriesData<V> | EventSeriesData<V>, mergingFn?: MergingStrategyName | MergingFunctionSpec<V, V> | ((values: readonly V[]) => V)): TimeSeriesData<V> | EventSeriesData<V>
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md)
<!-- END GENERATED -->

Inserts new observations into a series with a merging policy.

## Details

- `TimeSeriesInsert(series, insertion, mergingFn?)` inserts one `[time, value]` pair (a list of pairs, or a whole series) into the series and merges collisions with `mergingFn` (a [`MergingFunction`](../i-p/MergingFunction.md) name, spec or custom function, default `'mean'`), returning the new frozen series of the input's kind.

## Examples

### Basic Examples

```ts
const r = TimeSeriesInsert([1, 2, 3], [1.5, 9]);
[r.timestamps, r.values]; // => [[0, 1, 1.5, 2], [1, 2, 9, 3]]
```

## See Also

[`MergingFunction`](../i-p/MergingFunction.md) shapes the collision policy.
