# TimeSeriesQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesQ(x: unknown): x is TimeSeriesData<unknown>
```

**See Also:** [`TimeSeriesMap`](TimeSeriesMap.md) · [`TimeSeriesMapThread`](TimeSeriesMapThread.md) · [`TimeSeriesRescale`](TimeSeriesRescale.md) · [`TimeSeriesShift`](TimeSeriesShift.md) · [`TimeSeriesThread`](TimeSeriesThread.md) · [`TimeSeriesWindow`](TimeSeriesWindow.md)
<!-- END GENERATED -->

Tests whether a value is a valid time series object.

## Details

- `TimeSeriesQ(x)` returns `true` exactly when `x` is a `TimeSeries` object whose `values` array matches a `timestamps` array of finite, non-decreasing numbers, one value per time.
- Event series, ensembles, plain arrays and all other values are `false`; the function never throws.

## Examples

### Basic Examples

```ts
TimeSeriesQ(TimeSeries([1, 2])); // => true
TimeSeriesQ([1, 2]); // => false
```

## See Also

[`TimeSeries`](../../statistical-models/t-x/TimeSeries.md) builds the objects this predicate accepts.
