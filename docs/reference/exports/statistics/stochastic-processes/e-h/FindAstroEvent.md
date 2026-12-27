# FindAstroEvent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
FindAstroEvent(eventType: AstroEventType, startDate: Date | string | number, opts?: FindAstroEventOptions): AstroEventResult | readonly AstroEventResult[]
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](EventSeriesAccumulate.md) · [`EventSeriesLookup`](EventSeriesLookup.md) · [`EventSeriesQ`](EventSeriesQ.md) · [`HolidayCalendar`](HolidayCalendar.md) · [`MergingFunction`](../i-p/MergingFunction.md)
<!-- END GENERATED -->

Computes astronomical events such as sunrise and sunset.

## Details

- `FindAstroEvent(eventType, startDate, opts?)` with `eventType` (`'Sunrise'`, `'Sunset'`, ...) returns the first event at or after `startDate` (`AstroEventResult` with `event`, `date`, `timestamp`, `julianDay`) or, over `opts.days`, the array of one result per day (deterministic, from the built-in solar model).

## Examples

### Basic Examples

```ts
const r = FindAstroEvent('Sunrise', '2026-01-01');
[r.event, Math.round(r.timestamp / 1e6) * 1e6]; // => ['Sunrise', 1767247000000]
```

## See Also

[`HolidayCalendar`](HolidayCalendar.md) is the calendar-side companion of the same file.
