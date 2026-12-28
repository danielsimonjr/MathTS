# detectCellType

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/parser.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/parser.ts)

**Surfaces:** package root

**Usage**

```ts
detectCellType(cell: Record<string, unknown>): CellType
```

**See Also:** [`isV2Version`](isV2Version.md) · [`parseWorkbook`](parseWorkbook.md) · [`parseWorkbookDocument`](parseWorkbookDocument.md) · [`serializeWorkbook`](serializeWorkbook.md) · [`stripOutputs`](stripOutputs.md) · [`validateWorkbookObject`](validateWorkbookObject.md)
<!-- END GENERATED -->

Detect the type of a cell from its YAML mapping and return the type key.

## Details

- `detectCellType(cell)` returns the first key it finds in this order — `markdown`, `code`, `tensor`, `equation`, `visualization`, `data`, `test`, `export`, `import`.
- A mapping with no recognized type key gives `'code'`.
- Detection takes no workbook version. Use `parseWorkbook` to check that a cell has exactly one type key supported by its version. In version 1.0, `import` alongside a supported type counts as metadata. Version 2.0 treats it as a type key.

## Examples

### Basic Examples

```ts
detectCellType({ id: 'a', code: '1 + 1' }); // => 'code'
detectCellType({ id: 'b', markdown: '# Title' }); // => 'markdown'
detectCellType({ id: 'lib', import: './constants.mtsw' }); // => 'import'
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
