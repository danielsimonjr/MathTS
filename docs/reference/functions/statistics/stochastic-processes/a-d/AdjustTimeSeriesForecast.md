# AdjustTimeSeriesForecast

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
AdjustTimeSeriesForecast(modelOrForecast: LinearTimeSeriesProcess | AdjustedForecastResult, newData: SeriesInput<number>, steps?: number): AdjustedForecastResult
```

**See Also:** [`CastColumns`](CastColumns.md) · [`Databin`](Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md) · [`MergingFunction`](../i-p/MergingFunction.md)
<!-- END GENERATED -->

Re-fits a forecast model after new data arrives.

## Details

- `AdjustTimeSeriesForecast(modelOrForecast, newData, steps?)` takes a linear time-series process (or a prior adjusted-forecast result), folds the new observations `newData` into the model, and re-forecasts `steps` steps (the model's own default when omitted), returning the `AdjustedForecastResult` with the updated forecast values and their time points.

## Examples

### Basic Examples

```ts
const p = MAProcess([0.5], 1);
const f = RandomFunction(p, 8, { seed: 1 });
AdjustTimeSeriesForecast(p, f.values, 1).steps; // => 1
```

## See Also

[`TimeSeriesForecast`](../../statistical-models/t-x/TimeSeriesForecast.md) is the plain forecast without re-fitting.
