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

- `renameCell(wb, oldId, newId)` returns a new workbook; the input workbook does not change. The cached `output` and `error` of every cell stay in place, because a rename is a pure relabel and no value changes.
- Each dependent of the renamed cell gets `newId` in its `dependsOn` list, and each whole-word match of `oldId` in the content of a dependent is replaced with `newId` — a dependent reads its dependency by the id as a variable in its content.
- The rewrite of the content matches whole words only. A content string that holds `oldId` inside a word keeps it; a content string that holds it inside a literal can change with it.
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
