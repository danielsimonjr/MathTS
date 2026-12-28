# readDocument

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/document-file.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/document-file.ts)

**Surfaces:** package root

**Usage**

```ts
readDocument(path: string): DocumentFile
```

**See Also:** [`createDocument`](createDocument.md) · [`saveDocument`](saveDocument.md)
<!-- END GENERATED -->

Open a local workbook and return its source and disk snapshot without running cells.

## Details

Text workbooks (`.mtsw`) can use version 1.0 or 2.0. The MDZ profile accepts
only version 1.0 source, including workbooks that omit the version field.
For a `.mdz` file, this checks the MathTS profile, digests, graph and generated
preview. An invalid archive produces an error. A valid digest alone cannot
authenticate an author or confirm cached answers.

The `sha256` field covers the complete file. Compare `sourceSha256` to check
whether two files contain identical YAML. Use `parseWorkbook(file.content)`
for YAML diagnostics and the editable model.

## Examples

Open a freshly created workbook and read the expression behind its first cell.

```ts
const fs = await import('node:fs');
const { tmpdir } = await import('node:os');
const { join } = await import('node:path');
const dir = fs.mkdtempSync(join(tmpdir(), 'mathts-'));
const path = join(dir, 'area.mdz');
createDocument(path, 'cells: [{ id: area, code: "6 * 7" }]');
const file = readDocument(path);
const result = parseWorkbook(file.content);
result.workbook?.cells[0]?.content; // => '6 * 7'
fs.rmSync(dir, { recursive: true });
```

## See Also

Pass the snapshot to [`saveDocument`](saveDocument.md) to detect concurrent
edits. Use [`extractWorkbook`](../../document/a-v/extractWorkbook.md) to recover
the original source directly from archive bytes.
