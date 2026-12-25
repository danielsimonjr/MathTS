# RenameColumns

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
RenameColumns<T extends TabularData>(table: T, mapping: Readonly<Record<string, string>> | readonly (readonly [string, string])[] | readonly string[]): T
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md)
<!-- END GENERATED -->

Renames the columns of a tabular table.

## Details

- `RenameColumns(table, mapping)` returns the new frozen table with the renamed columns: `mapping` is an object (`old` to `new`), a `[old, new]` pair list, or a full list of new names in column order; the values pass through unchanged.

## Examples

### Basic Examples

```ts
const t = RenameColumns({ columns: { x: [1, 2] } }, { x: 'y' });
[t.columnNames, t.columns.y]; // => [['y'], [1, 2]]
```

## See Also

[`CastColumns`](../a-d/CastColumns.md) converts values rather than names.
