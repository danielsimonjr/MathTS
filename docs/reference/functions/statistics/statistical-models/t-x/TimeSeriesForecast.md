# TimeSeriesForecast

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/timeseries-and-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/timeseries-and-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesForecast(series: NumericSequence | SeriesRecord, steps: number, opts?: TimeSeriesForecastOptions): TimeSeriesForecastResult
```

**See Also:** [`Association`](../a-c/Association.md) · [`EditDistance`](../d-e/EditDistance.md) · [`EventSeries`](../d-e/EventSeries.md) · [`FindFormula`](../f/FindFormula.md) · [`Interpolation`](../g-k/Interpolation.md) · [`SequenceCount`](../s/SequenceCount.md) · [`TimeSeries`](TimeSeries.md)
<!-- END GENERATED -->

Extends a series forward with an AR model forecast.

## Details

- `TimeSeriesForecast(series, steps, opts?)` takes a numeric series (a plain list, pair list, or series object) and forecasts `steps` (a positive integer) future values with the autoregressive model of `opts.order` (default an automatic pick).
- The result is `{ values, times, standardErrors, lower, upper, model, order }`: the forecast values, their future time points, the per-step standard errors, and the pointwise prediction bands `lower` and `upper`.

## Examples

### Basic Examples

```ts
const f = TimeSeriesForecast([10, 12, 14, 16, 18], 2);
[f.values[0], f.model]; // => [15.6, 'AR(1)']
```

## See Also

[`TimeSeries`](TimeSeries.md) is the container this forecast extends.
