# unitTable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/unit-table.ts)

**Surfaces:** functions export

**Usage**

```ts
unitTable(columns: Readonly<Record<string, UnitTableColumnSpec | readonly unknown[]>>): UnitTable
```

**See Also:** [`formatUnitTable`](formatUnitTable.md)
<!-- END GENERATED -->

Build a table in which each column has its own unit.

## Details

- Each column is `{ unit, values }` or just the values; a column of quantities without `unit` takes the unit of its first value.
- `columns` holds quantities; `rows` holds the bare numbers in the unit of their column.

## Examples

### Basic Examples

```ts
unitTable({ t: { unit: 's', values: [1, 2] }, d: { unit: 'm', values: [3, 8] } }).rows; // => [[1, 3], [2, 8]]
```

## See Also

[`formatUnitTable`](formatUnitTable.md), [`writeCsv`](writeCsv.md), and [`writePrn`](writePrn.md).
