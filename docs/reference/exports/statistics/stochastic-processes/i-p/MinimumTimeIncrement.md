# MinimumTimeIncrement

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
MinimumTimeIncrement(input: SeriesInput<unknown> | readonly (number | Date)[]): number
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md)
<!-- END GENERATED -->

Smallest time gap of a series.

## Details

- `MinimumTimeIncrement(input)` returns the smallest positive difference between consecutive times of the series (a series input, or a bare time list of numbers and dates); a single time or equal neighbors yield the matching behavior (`0` or the increment).

## Examples

### Basic Examples

```ts
MinimumTimeIncrement([1, 2, 4]); // => 1
MinimumTimeIncrement([
  [0, 1],
  [0.5, 2],
  [2, 3],
]); // => 0.5
```

## See Also

[`RegularlySampledQ`](../q-s/RegularlySampledQ.md) compares the gaps against one value.
