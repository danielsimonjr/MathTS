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
- `type` must be a supported cell type (`code`, `markdown`, `data`, `test`, `equation`, or `visualization`). `dependsOn` must name existing cells and cannot name the cell itself; an empty list removes the dependency list.
- A change to `content` or `type` discards the cached `output` and `error` of the cell, because they are stale after it. A change to `dependsOn` alone keeps the cached values.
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

A change to the dependencies clears them in one edit:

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
