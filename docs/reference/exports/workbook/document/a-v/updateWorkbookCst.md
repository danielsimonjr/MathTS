# updateWorkbookCst

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/cst-update.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/cst-update.ts)

**Surfaces:** package root

**Usage**

```ts
updateWorkbookCst(originalYaml: string, next: Workbook): string
```

<!-- END GENERATED -->

Apply workbook edits to YAML while keeping comments and unchanged numeric literals.

## Details

- `updateWorkbookCst(originalYaml, next)` returns the updated source text. Pass the original `.mtsw` text and the workbook returned by an edit helper such as [`editCell`](editCell.md).
- An unchanged model preserves the original text. A blank source starts a new document.
- The updater checks the edited YAML by reading it back. It throws if an edit would change other values or leave the ownership of an annotated cell ambiguous.
- A plain text workbook can be upgraded explicitly to version 2. For an MDZ distribution, save a separate `.mtsw` copy before upgrading.

## Examples

### Basic Examples

Change the number of items and retain the note about the units.

```ts
const source = '# Price list\ncells:\n  - id: price\n    code: "3 * 5" # euros\n';
const { workbook } = parseWorkbook(source);
if (!workbook) throw new Error('Invalid price list');
const next = editCell(workbook, 'price', { content: '4 * 5' });
const updated = updateWorkbookCst(source, next);
updated.includes('# euros'); // => true
parseWorkbook(updated).workbook?.cells[0]?.content; // => '4 * 5'
```

### Scope

Upgrade the version in a plain text workbook and verify the result.

```ts
const source = 'version: "1.0"\ncells: []\n';
const { workbook } = parseWorkbook(source);
if (!workbook) throw new Error('Invalid workbook');
const upgraded = updateWorkbookCst(source, { ...workbook, version: '2.0' });
parseWorkbook(upgraded).workbook?.version; // => '2.0'
```

## See Also

[`serializeWorkbook`](serializeWorkbook.md) writes a fresh YAML document. [`renameCell`](renameCell.md) updates an identifier and its references before saving.
