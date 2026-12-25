# PivotToColumns

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
PivotToColumns<T extends TabularData>(table: T, keyCol: string, valueCol: string, opts?: PivotToColumnsOptions): T
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md)
<!-- END GENERATED -->

Pivots a long table into columns.

## Details

- `PivotToColumns(table, keyCol, valueCol, opts?)` reads the tabular table, splits the rows of the key column `keyCol` into one column per distinct key (`opts` follows `PivotToColumnsOptions` for the fill and aggregation of duplicates), and returns the new wide table.

## Examples

### Basic Examples

```ts
const t = PivotToColumns({ columns: { k: ['a', 'b'], v: [1, 2] } }, 'k', 'v');
[t.columnNames, t.rowCount]; // => [['a', 'b'], 1]
```

## See Also

[`CastColumns`](../a-d/CastColumns.md) converts the pivoted columns.
