# removeCell

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/edit.ts)

**Surfaces:** package root

**Usage**

```ts
removeCell(wb: Workbook, id: string, options?: { force?: boolean; }): RemoveResult
```

**See Also:** [`addCell`](addCell.md) · [`editCell`](editCell.md) · [`moveCell`](moveCell.md) · [`renameCell`](renameCell.md) · [`setMetadata`](setMetadata.md)
<!-- END GENERATED -->

Remove a cell from a workbook and return the new workbook.

## Details

- `removeCell(wb, id, options?)` returns a new workbook; the input workbook does not change. The result also lists the cells whose dependency list the removal edited.
- When other cells depend on the removed cell, the call throws unless `options.force` is set. With `force`, the removed cell leaves the `dependsOn` list of each dependent; a dependent whose list becomes empty loses the list.
- Each detached cell loses its cached `output` and `error`.
- The call throws when the cell does not exist, or when it has dependents and `force` is not set.

## Examples

### Basic Examples

```ts
const wb = parseWorkbook(
  'version: "1.0"\ncells:\n  - id: a\n    code: "1"\n  - id: b\n    code: a\n    depends_on: [a]'
).workbook;
const result = removeCell(wb, 'a', { force: true });
result.workbook.cells.length; // => 1
result.workbook.cells[0].id; // => 'b'
result.changedCells; // => ['b']
```

### Scope

Removing a cell with no dependents needs no `force`:

```ts
const wb = parseWorkbook(
  'version: "1.0"\ncells:\n  - id: a\n    code: "1"\n  - id: b\n    code: a\n    depends_on: [a]'
).workbook;
const result = removeCell(wb, 'b');
result.workbook.cells.length; // => 1
result.changedCells; // => []
```

The removal of a cell with dependents throws without `force`:

```ts
(() => {
  const wb = parseWorkbook(
    'version: "1.0"\ncells:\n  - id: a\n    code: "1"\n  - id: b\n    code: a\n    depends_on: [a]'
  ).workbook;
  try {
    removeCell(wb, 'a');
  } catch (e) {
    return e.message;
  }
})(); // => "Cell 'a' has dependents: b (use --force to remove and detach)"
```

## See Also

[`addCell`](addCell.md) adds a cell and [`editCell`](editCell.md) changes one. [`getDependents`](getDependents.md) lists the dependents of a cell before a removal.
