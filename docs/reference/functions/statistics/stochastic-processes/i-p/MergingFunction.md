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

Selects or builds the merging strategy of grouped series operations.

## Details

- `MergingFunction(spec?)` with a name (`'mean'` default, `'sum'`, `'min'`, `'max'`, `'median'`, `'count'`; `'first'` and `'last'` for any type; `'list'` to keep all values) returns the frozen `MergingFunctionSpec` with `kind` and `name`; a function `(values) => result` becomes a custom spec of the same shape.
- [`TimeSeriesAggregate`](../t-w/TimeSeriesAggregate.md) and [`TimeSeriesInsert`](../t-w/TimeSeriesInsert.md) consume the spec when several samples share one time.

## Examples

### Basic Examples

```ts
MergingFunction().name; // => 'mean'
MergingFunction('first').name; // => 'first'
```

## See Also

[`TimeSeriesAggregate`](../t-w/TimeSeriesAggregate.md) applies the merged values.
