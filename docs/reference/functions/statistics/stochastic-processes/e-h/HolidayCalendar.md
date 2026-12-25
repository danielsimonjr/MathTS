# HolidayCalendar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
HolidayCalendar(calendarSpec?: 'UnitedStates' | 'US' | 'NYSE' | 'UnitedKingdom' | 'UK' | 'TARGET' | 'EU' | 'None' | readonly (Date | string | number)[] | ((date: Date) => boolean)): HolidayCalendarSpec
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](EventSeriesAccumulate.md) · [`EventSeriesLookup`](EventSeriesLookup.md) · [`EventSeriesQ`](EventSeriesQ.md) · [`FindAstroEvent`](FindAstroEvent.md) · [`MergingFunction`](../i-p/MergingFunction.md)
<!-- END GENERATED -->

Holiday calendar spec for date-aware series operations.

## Details

- `HolidayCalendar(calendarSpec?)` with a named calendar (`'UnitedStates'`/`'US'`, `'NYSE'`, `'UnitedKingdom'`/`'UK'`, `'TARGET'`/`'EU'`, `'None'`) or a custom holiday list or predicate returns the frozen `HolidayCalendarSpec` whose `contains(date)` reader answers whether that date is a holiday.

## Examples

### Basic Examples

```ts
HolidayCalendar('UnitedStates').name; // => 'UnitedStates'
```

## See Also

[`TimeSeriesWindow`](../t-w/TimeSeriesWindow.md) consumes the calendar through the window specs.
