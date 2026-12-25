# Databin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
Databin(idOrBin: string | DatabinData<Record<string, unknown>>, entriesOrRange?: readonly DatabinEntry<Record<string, unknown>>[] | DatabinRangeSpec, keys?: readonly string[]): DatabinData<Record<string, unknown>>
```

**See Also:** [`AdjustTimeSeriesForecast`](AdjustTimeSeriesForecast.md) · [`CastColumns`](CastColumns.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md) · [`MergingFunction`](../i-p/MergingFunction.md)
<!-- END GENERATED -->

Builds the Wolfram-style databin (record store) object.

## Details

- `Databin(idOrBin, entriesOrRange?, keys?)` creates the frozen `DatabinData` with `kind: 'Databin'`: an `id`, the `entries` (each `{ timestamp, data }` record or pair list; a `DatabinRangeSpec` selects a slice of an existing bin), the materialized `timestamps` and `values`, the `length` and the union of record keys.
- Feed the bin to the series functions: `EventSeriesAccumulate`, [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) and the transforms accept the bin's entries directly.

## Examples

### Basic Examples

```ts
const b = Databin('b1', [
  { timestamp: 0, data: { x: 1 } },
  { timestamp: 1, data: { x: 2 } },
]);
[b.id, b.length]; // => ['b1', 2]
```

## See Also

[`EventSeriesLookup`](../e-h/EventSeriesLookup.md) reads a bin (or any series) at a time.
