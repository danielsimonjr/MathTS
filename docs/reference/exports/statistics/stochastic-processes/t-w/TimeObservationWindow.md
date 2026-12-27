# TimeObservationWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeObservationWindow(startOrSeries: number | Date | string | SeriesInput<unknown>, end?: number | Date | string, opts?: { readonly includeStart?: boolean; readonly includeEnd?: boolean; }): TimeObservationWindowSpec
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md)
<!-- END GENERATED -->

Time-observation window spec with included bounds.

## Details

- `TimeObservationWindow(startOrSeries, end?, opts?)` from two time values (or one series, from its observation range) builds the frozen `TimeObservationWindowSpec`: `start`, `end`, `duration`, and whether each bound is included (`opts.includeStart`/`includeEnd`, defaults `true`).

## Examples

### Basic Examples

```ts
const w = TimeObservationWindow(1, 2);
[w.start, w.duration]; // => [1, 1]
```

## See Also

[`TimeSeriesWindow`](TimeSeriesWindow.md) cuts the series to such a window.
