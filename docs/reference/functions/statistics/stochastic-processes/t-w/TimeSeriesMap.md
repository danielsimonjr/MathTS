# TimeSeriesMap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesMap<V, W>(f: (value: V) => W, series: TemporalData<V>): TemporalData<W>
TimeSeriesMap<V, W>(f: (value: V) => W, series: Exclude<SeriesInput<V>, TemporalData<V>>): TimedSeriesData<W>
```

**See Also:** [`TimeSeriesMapThread`](TimeSeriesMapThread.md) · [`TimeSeriesQ`](TimeSeriesQ.md) · [`TimeSeriesRescale`](TimeSeriesRescale.md) · [`TimeSeriesShift`](TimeSeriesShift.md) · [`TimeSeriesThread`](TimeSeriesThread.md) · [`TimeSeriesWindow`](TimeSeriesWindow.md)
<!-- END GENERATED -->
