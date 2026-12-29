# addCell

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/edit.ts)

**Surfaces:** package root

**Usage**

```ts
addCell(wb: Workbook, spec: { id: string; type: CellType; content?: string; dependsOn?: string[]; }, position?: CellPosition): Workbook
```

**See Also:** [`editCell`](editCell.md) · [`moveCell`](moveCell.md) · [`removeCell`](removeCell.md) · [`renameCell`](renameCell.md) · [`setMetadata`](setMetadata.md)
<!-- END GENERATED -->

Add a cell to a workbook and return a new workbook.

## Details

- `addCell(wb, spec, position?)` returns a new workbook; the input workbook does not change.
- `spec.id` must be a unique identifier (`[A-Za-z_][A-Za-z0-9_]*`). Version 1.0 accepts `code`, `markdown`, `data`, `test`, `equation` and `visualization` for `spec.type`. Version 2.0 also accepts `tensor`, `import` and `export`.
- `spec.dependsOn` names existing cells and cannot name the new cell itself. An empty `dependsOn` or an absent one stores no dependency list.
- `position` places the cell: `{ at: index }`, `{ before: id }`, or `{ after: id }`. The first set field wins. Without a position the cell goes at the end.
- The call throws when the id, type, dependencies, or position is invalid, or when the change introduces a dependency cycle. A workbook that already has a cycle stays editable.

## Examples

### Basic Examples

```ts
let wb = parseWorkbook('version: "1.0"\ncells: []').workbook;
wb = addCell(wb, { id: 'a', type: 'code', content: '1 + 1' });
wb.cells.length; // => 1
wb.cells[0].id; // => 'a'
wb.cells[0].content; // => '1 + 1'
wb = addCell(wb, { id: 'b', type: 'code', content: 'a * 2', dependsOn: ['a'] }, { before: 'a' });
wb.cells.length; // => 2
wb.cells[0].id; // => 'b'
```

### Scope

Add a matrix and a tensor cell that computes its trace in version 2.0.

```ts
let wb = parseWorkbook('version: "2.0"\ncells: []').workbook;
wb = addCell(wb, { id: 'A', type: 'tensor', content: 'values: [[1, 2], [3, 4]]' });
wb = addCell(wb, { id: 'tr', type: 'tensor', content: 'trace := A_{ii}', dependsOn: ['A'] });
const executor = createExecutor(wb);
await executor.runAll();
executor.getOutput('tr'); // => 5
```

The input workbook does not change:

```ts
let base = parseWorkbook('version: "1.0"\ncells: []').workbook;
addCell(base, { id: 'a', type: 'code', content: '1' });
base.cells.length; // => 0
```

An invalid id or an unknown dependency throws:

```ts
(() => {
  const base = parseWorkbook('version: "1.0"\ncells: []').workbook;
  try {
    addCell(base, { id: '1x', type: 'code', content: '1' });
  } catch (e) {
    return e.message;
  }
})(); // => "Invalid cell id '1x': must be an identifier ([A-Za-z_][A-Za-z0-9_]*)"
```

Use an identifier as the id.

## See Also

[`editCell`](editCell.md) changes a cell of an existing workbook. [`removeCell`](removeCell.md) and [`moveCell`](moveCell.md) place and remove cells. [`renameCell`](renameCell.md) keeps every reference of the dependents consistent.
