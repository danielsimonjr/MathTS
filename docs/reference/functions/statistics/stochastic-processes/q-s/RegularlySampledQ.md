# RegularlySampledQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
RegularlySampledQ(input: unknown, tol?: number): boolean
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md)
<!-- END GENERATED -->

Tests whether the times of a series are equally spaced.

## Details

- `RegularlySampledQ(input, tol?)` returns `true` when the consecutive time gaps of the series input (or bare time list) agree within `tol` (a relative default); anything else is `false`, and the function never throws.

## Examples

### Basic Examples

```ts
RegularlySampledQ([1, 2, 3, 4]); // => true
RegularlySampledQ([1, 2, 4]); // => false
```

## See Also

[`MinimumTimeIncrement`](../i-p/MinimumTimeIncrement.md) reads the gap itself.
