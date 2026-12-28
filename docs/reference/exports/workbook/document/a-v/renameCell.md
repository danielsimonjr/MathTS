# renameCell

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/edit.ts)

**Surfaces:** package root

**Usage**

```ts
renameCell(wb: Workbook, oldId: string, newId: string): Workbook
```

**See Also:** [`addCell`](addCell.md) · [`editCell`](editCell.md) · [`moveCell`](moveCell.md) · [`removeCell`](removeCell.md) · [`setMetadata`](setMetadata.md)
<!-- END GENERATED -->

Rename a cell and return a new workbook.

## Details

- `renameCell(wb, oldId, newId)` leaves the input workbook unchanged. The renamed cell keeps its cached result. Rewriting a dependent clears its `output` and `error` and those of its own dependents.
- Each direct dependent gets `newId` in its `dependsOn` list. In version 2.0, a rename updates tensor operands and the `source` of an export. Import paths, export targets and index labels stay unchanged.
- Other cell types use whole-word matching. The rewrite can also change an identifier inside a string literal.
- The call throws when `oldId` does not name a cell, when `newId` is not an identifier (`[A-Za-z_][A-Za-z0-9_]*`), or when `newId` is already in use.

## Examples

### Basic Examples

```ts
const wb = parseWorkbook(
  'version: "1.0"\ncells:\n  - id: a\n    code: "1"\n  - id: b\n    code: a * 2\n    depends_on: [a]'
).workbook;
const renamed = renameCell(wb, 'a', 'alpha');
renamed.cells[1].dependsOn; // => ['alpha']
renamed.cells[1].content; // => 'alpha * 2'
```

### Scope

Rename a version 2.0 tensor cell and check which answers are still valid.

```ts
const wb = parseWorkbook(
  'version: "2.0"\ncells:\n  - id: A\n    tensor: "values: [[5]]"\n    output: [[5]]\n  - id: tr\n    tensor: "trace := A_{ii}"\n    depends_on: [A]\n    output: 5'
).workbook;
const renamed = renameCell(wb, 'A', 'B');
renamed.cells[0].output; // => [[5]]
renamed.cells[1].dependsOn; // => ['B']
renamed.cells[1].content; // => 'trace := B_{ii}'
renamed.cells[1].output; // => undefined
```

A rename of a cell with no dependents changes the id alone:

```ts
const wb = parseWorkbook('version: "1.0"\ncells:\n  - id: a\n    code: "1"').workbook;
const renamed = renameCell(wb, 'a', 'x');
renamed.cells[0].id; // => 'x'
```

A non-identifier id throws:

```ts
(() => {
  const wb = parseWorkbook('version: "1.0"\ncells:\n  - id: a\n    code: "1"').workbook;
  try {
    renameCell(wb, 'a', '1x');
  } catch (e) {
    return e.message;
  }
})(); // => "Invalid cell id '1x': must be an identifier ([A-Za-z_][A-Za-z0-9_]*)"
```

An id that is already in use throws:

```ts
(() => {
  const wb = parseWorkbook(
    'version: "1.0"\ncells:\n  - id: a\n    code: "1"\n  - id: b\n    code: "2"'
  ).workbook;
  try {
    renameCell(wb, 'a', 'b');
  } catch (e) {
    return e.message;
  }
})(); // => "Duplicate cell id 'b'"
```

## See Also

[`editCell`](editCell.md) changes the content of a cell without touching its id. [`addCell`](addCell.md) and [`removeCell`](removeCell.md) add and remove cells.
