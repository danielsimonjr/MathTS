# TimeSeriesMapThread

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesMapThread<V, W, A = unknown>(f: (time: number, value: V, ...extra: A[]) => W, series: TemporalData<V>, lists?: readonly (readonly A[])[]): TemporalData<W>
TimeSeriesMapThread<V, W, A = unknown>(f: (time: number, value: V, ...extra: A[]) => W, series: Exclude<SeriesInput<V>, TemporalData<V>>, lists?: readonly (readonly A[])[]): TimedSeriesData<W>
```

**See Also:** [`TimeSeriesMap`](TimeSeriesMap.md) · [`TimeSeriesQ`](TimeSeriesQ.md) · [`TimeSeriesRescale`](TimeSeriesRescale.md) · [`TimeSeriesShift`](TimeSeriesShift.md) · [`TimeSeriesThread`](TimeSeriesThread.md) · [`TimeSeriesWindow`](TimeSeriesWindow.md)
<!-- END GENERATED -->

Applies `f(time, value, ...extra)` to every sample of a series.

## Details

- `TimeSeriesMapThread(f, series, lists?)` matches Wolfram `TimeSeriesMapThread`; without `lists` the callback reads `(time, value)`.
- `lists` is an array of arrays, each of the length of the series; the `i`-th element of each is passed as the next argument at sample `i`.
- Any input series form is accepted (value list, pair list, event series, time series, ensemble) and the output keeps the kind.

## Examples

### Basic Examples

```ts
TimeSeriesMapThread(
  (t, x) => t * x,
  [
    [1, 10],
    [2, 20],
  ]
).values; // => [10, 40]
```

## See Also

[`TimeSeriesMap`](TimeSeriesMap.md) maps the values alone, and [`TimeSeriesThread`](TimeSeriesThread.md) combines several series.
