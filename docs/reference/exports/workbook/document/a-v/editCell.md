# editCell

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/edit.ts)

**Surfaces:** package root

**Usage**

```ts
editCell(wb: Workbook, id: string, changes: { content?: string; type?: CellType; dependsOn?: string[]; }): Workbook
```

**See Also:** [`addCell`](addCell.md) · [`moveCell`](moveCell.md) · [`removeCell`](removeCell.md) · [`renameCell`](renameCell.md) · [`setMetadata`](setMetadata.md)
<!-- END GENERATED -->

Change the content, type or dependencies of a cell and return a new workbook.

## Details

- `editCell(wb, id, changes)` returns a new workbook; the input workbook does not change.
- `changes` carries the fields to change: `content`, `type`, or `dependsOn`. An absent field keeps its value.
- Version 1.0 accepts `code`, `markdown`, `data`, `test`, `equation` and `visualization` for `type`. Version 2.0 also accepts `tensor`, `import` and `export`.
- `dependsOn` must name existing cells and cannot name the cell itself. An empty list removes the dependency list.
- Changing the content, type or dependency list clears cached `output` and `error` values for the edited cell and all its direct and indirect dependents.
- The call throws when the cell does not exist, when the type or dependencies are invalid, or when a dependency change introduces a new dependency cycle.

## Examples

### Basic Examples

```ts
let wb = parseWorkbook('version: "1.0"\ncells:\n  - id: a\n    code: "1 + 1"').workbook;
wb = editCell(wb, 'a', { content: '2 + 2' });
wb.cells[0].content; // => '2 + 2'
wb.cells[0].type; // => 'code'
```

Change the type of the same cell:

```ts
let wb = parseWorkbook('version: "1.0"\ncells:\n  - id: a\n    code: "1 + 1"').workbook;
wb = editCell(wb, 'a', { type: 'test', content: 'true' });
wb.cells[0].type; // => 'test'
```

### Scope

Replace a code cell with a tensor cell in version 2.0. The edit drops the old answer.

```ts
const wb = parseWorkbook('version: "2.0"\ncells: [{ id: a, code: "1", output: 1 }]').workbook;
const changed = editCell(wb, 'a', { type: 'tensor', content: 'values: [2, 3]' });
changed.cells[0].type; // => 'tensor'
changed.cells[0].output; // => undefined
wb.cells[0].output; // => 1
```

Clear the dependency list in one edit.

```ts
let wb = parseWorkbook(
  'version: "1.0"\ncells:\n  - id: a\n    code: "1"\n  - id: b\n    code: a\n    depends_on: [a]'
).workbook;
wb = editCell(wb, 'b', { dependsOn: [] });
wb.cells[1].dependsOn; // => undefined
```

An unknown cell id throws:

```ts
(() => {
  const wb = parseWorkbook('version: "1.0"\ncells: []').workbook;
  try {
    editCell(wb, 'a', { content: '1' });
  } catch (e) {
    return e.message;
  }
})(); // => "No such cell: 'a'"
```

## See Also

[`addCell`](addCell.md) adds a cell and [`removeCell`](removeCell.md) removes one. [`renameCell`](renameCell.md) changes the id of a cell together with every reference to it.
