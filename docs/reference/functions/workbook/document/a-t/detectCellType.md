# detectCellType

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/parser.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/parser.ts)

**Surfaces:** package root

**Usage**

```ts
detectCellType(cell: Record<string, unknown>): CellType
```

**See Also:** [`parseWorkbook`](parseWorkbook.md) · [`serializeWorkbook`](serializeWorkbook.md) · [`stripOutputs`](stripOutputs.md)
<!-- END GENERATED -->

Detect the type of a cell from its YAML mapping and return the type key.

## Details

- `detectCellType(cell)` returns the first recognized type key of the mapping, in detection-precedence order: `markdown`, `code`, `tensor`, `equation`, `visualization`, `data`, `test`, `export`.
- A mapping with no recognized type key gives `'code'`.
- The parser uses the same precedence rule and rejects a cell that carries more than one type key; `detectCellType` alone returns the first one. A mapping with none returns the `'code'` default.

## Examples

### Basic Examples

```ts
detectCellType({ id: 'a', code: '1 + 1' }); // => 'code'
detectCellType({ id: 'b', markdown: '# Title' }); // => 'markdown'
```

### Scope

A mapping with no type key falls back to `code`:

```ts
detectCellType({ id: 'c' }); // => 'code'
```

The first key in the precedence order wins:

```ts
detectCellType({ id: 'd', data: 'a: 1', test: 'true' }); // => 'data'
```

## See Also

[`parseWorkbook`](parseWorkbook.md) validates the type keys of every cell of a workbook and reports a cell that carries more than one.
