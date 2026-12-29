# parseWorkbookDocument

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/parser.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/parser.ts)

**Surfaces:** package root

**Usage**

```ts
parseWorkbookDocument(doc: unknown): ParseResult
```

**See Also:** [`detectCellType`](detectCellType.md) · [`isV2Version`](isV2Version.md) · [`parseWorkbook`](parseWorkbook.md) · [`serializeWorkbook`](serializeWorkbook.md) · [`stripOutputs`](stripOutputs.md) · [`validateWorkbookObject`](validateWorkbookObject.md)
<!-- END GENERATED -->

Convert a decoded YAML mapping into a workbook and report any structural problems.

## Details

- `parseWorkbookDocument(doc)` accepts the mapping that a YAML reader produced. For a string containing the original YAML, use [`parseWorkbook`](parseWorkbook.md).
- Each cell has an `id` and a key such as `code` or `markdown` that holds its content. The parser converts `depends_on` to `dependsOn` and verifies that each dependency names a cell.
- A missing version defaults to `'1.0'`. Version 2 adds `tensor`, `import` and `export` cells.
- A successful result contains a `workbook`. A failed result contains `errors`. Check `warnings` even when parsing succeeds.

## Examples

### Basic Examples

Inspect a calculation and its dependency without executing either cell.

```ts
const result = parseWorkbookDocument({
  cells: [
    { id: 'radius', code: '3' },
    { id: 'area', code: 'pi * radius^2', depends_on: ['radius'] },
  ],
});
result.success; // => true
result.workbook?.cells[1]?.dependsOn; // => ['radius']
result.workbook?.cells[1]?.output; // => undefined
```

### Possible Issues

Cell identifiers must be unique even when the cells have different types.

```ts
const duplicate = parseWorkbookDocument({
  cells: [
    { id: 'radius', code: '3' },
    { id: 'radius', markdown: 'Radius in cm' },
  ],
});
duplicate.errors; // => ['Duplicate cell id: "radius"']
```

## See Also

[`validateWorkbookObject`](validateWorkbookObject.md) checks cells already expressed as `type` and `content`. [`serializeWorkbook`](serializeWorkbook.md) writes the workbook to YAML.
