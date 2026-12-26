# formatUnitTable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/unit-table.ts)

**Surfaces:** functions export

**Usage**

```ts
formatUnitTable(table: UnitTable): string
```

**See Also:** [`unitTable`](unitTable.md)
<!-- END GENERATED -->

Write a unit table as text: names, units, and one row per line.

## Details

- Takes the table built by `unitTable`.
- Emits a line of names, a line of units (in parentheses), and one line per row, in aligned columns.

## Examples

### Basic Examples

```ts
formatUnitTable(unitTable({ t: { unit: 's', values: [1] }, d: { unit: 'm', values: [3] } })); // => '  t    d\n(s)  (m)\n  1    3\n'
```

## See Also

[`unitTable`](unitTable.md), [`writeCsv`](writeCsv.md), and [`writePrn`](writePrn.md).
