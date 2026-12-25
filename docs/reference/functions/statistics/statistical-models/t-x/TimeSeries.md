# TimeSeries

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/timeseries-and-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/timeseries-and-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeries(dataOrTimes: readonly (readonly [number, number])[] | NumericSequence, valuesOrOpts?: NumericSequence | TimeSeriesOptions, opts?: TimeSeriesOptions): TimeSeriesObject
```

**See Also:** [`Association`](../a-c/Association.md) · [`EditDistance`](../d-e/EditDistance.md) · [`EventSeries`](../d-e/EventSeries.md) · [`FindFormula`](../f/FindFormula.md) · [`Interpolation`](../g-k/Interpolation.md) · [`SequenceCount`](../s/SequenceCount.md) · [`TimeSeriesForecast`](TimeSeriesForecast.md)
<!-- END GENERATED -->

Wolfram-style resampled time series container.

## Details

- `TimeSeries(pairs)`, `TimeSeries(times, values, opts?)` or `TimeSeries(values, opts?)` (implicit times `0, 1, 2, ...`) builds the frozen `TimeSeriesObject` with `kind: 'TimeSeries'`, sorted `times` (also `timestamps`) and `values`.
- The object reads values with `at(t)` (resampled by `opts.resamplingMethod`, linear by default; outside the range gives `NaN`) and carries the `path` pair list the stochastic-process functions consume.

## Examples

### Basic Examples

```ts
const t = TimeSeries([1, 2, 3], [10, 20, 30]);
[t.kind, t.values]; // => ['TimeSeries', [10, 20, 30]]
TimeSeries([
  [0, 5],
  [1, 7],
]).at(0.5); // => 6
```

## See Also

[`EventSeries`](../d-e/EventSeries.md) does not interpolate, and [`TimeSeriesForecast`](TimeSeriesForecast.md) extends the series forward.
