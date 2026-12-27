# TimeSeriesThread

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesThread<W>(f: (values: number[]) => W, seriesList: readonly SeriesInput<number>[], options?: TimeSeriesThreadOptions): TimedSeriesData<W>
```

**See Also:** [`TimeSeriesMap`](TimeSeriesMap.md) · [`TimeSeriesMapThread`](TimeSeriesMapThread.md) · [`TimeSeriesQ`](TimeSeriesQ.md) · [`TimeSeriesRescale`](TimeSeriesRescale.md) · [`TimeSeriesShift`](TimeSeriesShift.md) · [`TimeSeriesWindow`](TimeSeriesWindow.md)
<!-- END GENERATED -->

Combines several series into one value per time.

## Details

- `TimeSeriesThread(f, [ts1, ts2, ...], options?)` matches Wolfram `TimeSeriesThread`: the result times are the union of the input times, and the value at `t` is `f([ts1(t), ts2(t), ...])`.
- Time series are resampled at the times they do not have (linear by default, extendable through `options.resamplingMethod`); an event series is not interpolated, its value at another time is `NaN`.
- The result is an event series when every input is one, else a time series; an empty series list throws `RangeError`.

## Examples

### Basic Examples

```ts
TimeSeriesThread(
  ([a, b]) => a + b,
  [
    [1, 2, 3],
    [10, 20, 30],
  ]
).values; // => [11, 22, 33]
```

## See Also

[`TimeSeriesMapThread`](TimeSeriesMapThread.md) maps one series with extra lists.
