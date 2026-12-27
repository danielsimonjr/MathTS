# MovingMap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
MovingMap<V = number, R = number>(fn: ((windowValues: readonly V[], windowTimestamps: readonly number[]) => R) | Readonly<Record<string, (windowValues: readonly V[], windowTimestamps: readonly number[]) => R>>, series: SeriesInput<V>, windowSpec: MovingMapWindowSpec, padding?: MovingMapPadding<V>): TimeSeriesData<R> | TimeSeriesData<Readonly<Record<string, R>>>
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md)
<!-- END GENERATED -->

Windowed transformation of a series.

## Details

- `MovingMap(fn, series, windowSpec, opts?)` slides the window of `windowSpec` (a count, a time span, or a spec) over the series and builds the result series from `fn(windowValues, windowTimestamps)` per window: a named map (an object of function per column) is accepted as `fn` too.
- The result is a series (a `TimeSeries` for a plain input) with the window anchor times.

## Examples

### Basic Examples

```ts
const r = MovingMap((v) => v[0] + v[1], [1, 2, 3], 2);
[r.kind, r.values]; // => ['TimeSeries', [3, 5]]
```

## See Also

[`TimeSeriesWindow`](../t-w/TimeSeriesWindow.md) selects a range instead of windowing.
