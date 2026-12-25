# CastColumns

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
CastColumns<T extends TabularData>(table: T, casts: Readonly<Record<string, ColumnCastTarget>> | readonly (readonly [string, ColumnCastTarget])[]): T
```

**See Also:** [`AdjustTimeSeriesForecast`](AdjustTimeSeriesForecast.md) · [`Databin`](Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md) · [`MergingFunction`](../i-p/MergingFunction.md)
<!-- END GENERATED -->

Converts the column values of a tabular table to target types.

## Details

- `CastColumns(table, casts)` maps each named column through its target cast (a type name such as `'number'` or `'string'`, or an object with a `convert` function) and returns a new frozen table of the same kind; `casts` may be an object (name to target) or a `[name, target]` pair list.
- Column names not listed pass through unchanged; renaming is [`RenameColumns`](../q-s/RenameColumns.md).

## Examples

### Basic Examples

```ts
const t = CastColumns({ columns: { x: ['1', '2'] } }, { x: 'number' });
[t.kind, t.columns.x]; // => ['Tabular', [1, 2]]
```

## See Also

[`RenameColumns`](../q-s/RenameColumns.md) renames rather than converts.
