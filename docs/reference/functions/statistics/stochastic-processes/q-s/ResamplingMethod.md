# ResamplingMethod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
ResamplingMethod(method?: 'Linear' | 'Interpolation' | 'Constant' | 'HoldFromLeft' | 'HoldFromRight' | 'Nearest' | 'Spline' | 'ConstantValue', opts?: { readonly order?: number; readonly fillValue?: number; }): ResamplingMethodSpec
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md)
<!-- END GENERATED -->

Resampling-method spec for series reads and joins.

## Details

- `ResamplingMethod(method?, opts?)` with a name (`'Linear'` default, `'Interpolation'`, `'Constant'`/`'ConstantValue'`, `'HoldFromLeft'`, `'HoldFromRight'`, `'Nearest'`, `'Spline'` with `opts.order`, `opts.fillValue` for the constant fill) returns the frozen `ResamplingMethodSpec` the series reads and joins consume.

## Examples

### Basic Examples

```ts
ResamplingMethod().method; // => 'Linear'
```

## See Also

[`TimeSeriesWindow`](../t-w/TimeSeriesWindow.md) and [`TimeSeriesThread`](../t-w/TimeSeriesThread.md) carry the spec in their options.
