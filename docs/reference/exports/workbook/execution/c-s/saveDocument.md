# saveDocument

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/document-file.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/document-file.ts)

**Surfaces:** package root

**Usage**

```ts
saveDocument(path: string, workbook: Workbook, original?: DocumentFile, options?: { createOnly?: boolean; }): DocumentFile
```

**See Also:** [`createDocument`](createDocument.md) · [`readDocument`](readDocument.md)
<!-- END GENERATED -->

Write an edited workbook to disk and return the new snapshot.

## Details

Pass the snapshot returned by `readDocument` or the last successful save for
an in-place update. A changed file causes the write to fail. Reopen the file
to reconcile the changes or use a fresh path to preserve both versions.

In-place saves retain the file format. A new bare v1 destination defaults
to an archive with the `.mdz` suffix. Consult the returned path for future reads.
Unchanged documents retain their bytes. An edited MDZ archive keeps its
document ID and gets a new preview. To convert formats, supply the original
snapshot and a new path ending in `.mdz` or `.mtsw`. Use
`{ createOnly: true }` to require a new destination even for the original path.

The MDZ profile accepts version 1.0 only. To upgrade an archive, save the
version 1.0 workbook to a new `.mtsw` path first. Use the returned text
snapshot for the version 2.0 edit and save.

## Examples

Change the expression in a temporary workbook. Check the document ID and
inspect the new preview without evaluating the cell.

```ts
const fs = await import('node:fs');
const { tmpdir } = await import('node:os');
const { join } = await import('node:path');
const dir = fs.mkdtempSync(join(tmpdir(), 'mathts-'));
const path = join(dir, 'area.mdz');
const file = createDocument(path, 'cells: [{ id: area, code: "6 * 7" }]');
const model = parseWorkbook(file.content).workbook;
if (!model) throw new Error('Invalid workbook');
const edited = editCell(model, 'area', { content: '7 * 8' });
const saved = saveDocument(file.path, edited, file);
saved.documentId === file.documentId; // => true
saved.preview?.includes('7 * 8'); // => true
fs.rmSync(dir, { recursive: true });
```

## See Also

Use [`readDocument`](readDocument.md) to open the saved file, or
[`packWorkbook`](../../document/a-v/packWorkbook.md) to package YAML in memory.
