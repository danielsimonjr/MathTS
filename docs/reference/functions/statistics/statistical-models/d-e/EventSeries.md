# EventSeries

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/timeseries-and-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/timeseries-and-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
EventSeries(dataOrTimes: readonly (readonly [number, number])[] | NumericSequence, values?: NumericSequence): EventSeriesObject
```

**See Also:** [`Association`](../a-c/Association.md) · [`EditDistance`](EditDistance.md) · [`FindFormula`](../f/FindFormula.md) · [`Interpolation`](../g-k/Interpolation.md) · [`SequenceCount`](../s/SequenceCount.md) · [`TimeSeries`](../t-x/TimeSeries.md) · [`TimeSeriesForecast`](../t-x/TimeSeriesForecast.md)
<!-- END GENERATED -->

Wolfram-style timestamped event series container.

## Details

- `EventSeries(pairs)` (`[[t, v], ...]`), `EventSeries(times, values)` or `EventSeries(values)` (implicit times `0, 1, 2, ...`) builds the frozen `EventSeriesObject` with `kind: 'EventSeries'`, sorted `times` (also exposed as `timestamps`) and matching `values`.
- Unlike [`TimeSeries`](../t-x/TimeSeries.md), an event series does not interpolate: reading between events gives `NaN`, which is what the `TimeSeriesThread` machinery of the stochastic-process pages relies on.

## Examples

### Basic Examples

```ts
const e = EventSeries([
  [1, 5],
  [3, 7],
]);
[e.kind, e.values]; // => ['EventSeries', [5, 7]]
```

## See Also

[`TimeSeries`](../t-x/TimeSeries.md) is the resampled container.
