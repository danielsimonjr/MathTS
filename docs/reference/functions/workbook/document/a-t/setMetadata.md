# setMetadata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/edit.ts)

**Surfaces:** package root

**Usage**

```ts
setMetadata(wb: Workbook, changes: { title?: string; author?: string; description?: string; tags?: string[]; }): Workbook
```

**See Also:** [`addCell`](addCell.md) · [`editCell`](editCell.md) · [`moveCell`](moveCell.md) · [`removeCell`](removeCell.md) · [`renameCell`](renameCell.md)
<!-- END GENERATED -->

Set workbook-level metadata fields and return a new workbook.

## Details

- `setMetadata(wb, changes)` returns a new workbook; the input workbook does not change. The metadata fields that `changes` does not carry keep their value; they are never removed.
- The fields of `changes` are `title`, `author`, `description` (strings) and `tags` (a list of strings). Each present field replaces its value, including a replacement with `null`.
- The cell list, the cell content, and the runtime configuration are untouched.

## Examples

### Basic Examples

```ts
let wb = parseWorkbook('version: "1.0"\ncells: []').workbook;
wb = setMetadata(wb, { title: 'Demo' });
wb.metadata.title; // => 'Demo'
wb.metadata.tags; // => undefined
```

### Scope

Two calls keep every earlier field:

```ts
let wb = parseWorkbook('version: "1.0"\ncells: []').workbook;
wb = setMetadata(wb, { title: 'Demo', tags: ['math'] });
wb = setMetadata(wb, { title: 'Renamed' });
wb.metadata.title; // => 'Renamed'
wb.metadata.tags; // => ['math']
```

The input workbook does not change:

```ts
const base = parseWorkbook('version: "1.0"\ncells: []').workbook;
setMetadata(base, { title: 'Demo' });
base.metadata.title; // => undefined
```

## See Also

[`parseWorkbook`](parseWorkbook.md) reads the metadata of a workbook from its `.mtsw` source and [`serializeWorkbook`](serializeWorkbook.md) writes it back.
