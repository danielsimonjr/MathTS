# moveCell

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/edit.ts)

**Surfaces:** package root

**Usage**

```ts
moveCell(wb: Workbook, id: string, position: CellPosition): Workbook
```

**See Also:** [`addCell`](addCell.md) · [`editCell`](editCell.md) · [`removeCell`](removeCell.md) · [`renameCell`](renameCell.md) · [`setMetadata`](setMetadata.md)
<!-- END GENERATED -->

Move a cell to a new position and return a new workbook.

## Details

- `moveCell(wb, id, position)` returns a new workbook; the input workbook does not change. The dependency list of every cell stays in place, so a move never changes the dependency graph.
- `position` resolves in the same way as in `addCell`: `{ at: index }`, `{ before: id }`, or `{ after: id }`. The index range is the length of the cell list before the move, so any position the list could hold without the cell is valid.
- A move relative to the cell itself returns a copy of the workbook, unchanged.

## Examples

### Basic Examples

```ts
const wb = parseWorkbook(
  'version: "1.0"\ncells:\n  - id: a\n    code: "1"\n  - id: b\n    code: "2"\n  - id: c\n    code: "3"'
).workbook;
const moved = moveCell(wb, 'c', { at: 0 });
moved.cells.map((c) => c.id); // => ['c', 'a', 'b']
```

### Scope

A move after another cell:

```ts
const wb = parseWorkbook(
  'version: "1.0"\ncells:\n  - id: a\n    code: "1"\n  - id: b\n    code: "2"\n  - id: c\n    code: "3"'
).workbook;
const moved = moveCell(wb, 'a', { after: 'b' });
moved.cells.map((c) => c.id); // => ['b', 'a', 'c']
```

A move relative to the cell itself is a no-op:

```ts
const wb = parseWorkbook(
  'version: "1.0"\ncells:\n  - id: a\n    code: "1"\n  - id: b\n    code: "2"'
).workbook;
const moved = moveCell(wb, 'a', { before: 'a' });
moved.cells.map((c) => c.id); // => ['a', 'b']
```

An unknown cell id throws:

```ts
(() => {
  const wb = parseWorkbook('version: "1.0"\ncells: []').workbook;
  try {
    moveCell(wb, 'a', { at: 0 });
  } catch (e) {
    return e.message;
  }
})(); // => "No such cell: 'a'"
```

## See Also

[`addCell`](addCell.md) places a cell at a position when it is added. [`editCell`](editCell.md) and [`removeCell`](removeCell.md) change and remove cells.
