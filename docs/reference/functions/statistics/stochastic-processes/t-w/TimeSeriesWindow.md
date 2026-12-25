# TimeSeriesWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesWindow<V>(series: TemporalData<V>, window: readonly [TimeBound, TimeBound] | TimeObservationWindowSpec | WindowDaySpec, options?: TimeSeriesWindowOptions): TemporalData<V>
TimeSeriesWindow<V>(series: Exclude<SeriesInput<V>, TemporalData<V>>, window: readonly [TimeBound, TimeBound] | TimeObservationWindowSpec | WindowDaySpec, options?: TimeSeriesWindowOptions): TimedSeriesData<V>
```

**See Also:** [`TimeSeriesMap`](TimeSeriesMap.md) · [`TimeSeriesMapThread`](TimeSeriesMapThread.md) · [`TimeSeriesQ`](TimeSeriesQ.md) · [`TimeSeriesRescale`](TimeSeriesRescale.md) · [`TimeSeriesShift`](TimeSeriesShift.md) · [`TimeSeriesThread`](TimeSeriesThread.md)
<!-- END GENERATED -->
