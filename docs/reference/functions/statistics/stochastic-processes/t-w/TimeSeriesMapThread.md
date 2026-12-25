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
