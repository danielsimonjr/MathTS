# createDocument

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/document-file.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/document-file.ts)

**Surfaces:** package root

**Usage**

```ts
createDocument(path: string, source: string, overwrite?: boolean): DocumentFile
```

**See Also:** [`readDocument`](readDocument.md) · [`saveDocument`](saveDocument.md)
<!-- END GENERATED -->

Create a local workbook from YAML without evaluating any cells.

## Details

For a new v1 document, a bare name such as `study` creates `study.mdz`.
Use a `.mdz` suffix for a verified archive with a static Markdown preview
or `.mtsw` for a text workbook. With `MATHTS_WORKBOOK_DEFAULT_FORMAT=mtsw`,
the library keeps extensionless YAML paths literal. The returned
`DocumentFile` includes the file path, the exact source bytes and the hash of
the file on disk.

Use `.mtsw` for version 2.0 workbooks. The MDZ profile requires
`version: "1.0"` or an omitted version field.

Creation fails if the destination already exists. Set `overwrite` to `true`
only to replace an existing document with a new one. To keep its identity and
detect another editor's changes, read the file and use `saveDocument` instead.

## Examples

Create a calculation in a temporary directory and inspect the preview.

```ts
const fs = await import('node:fs');
const { tmpdir } = await import('node:os');
const { join } = await import('node:path');
const dir = fs.mkdtempSync(join(tmpdir(), 'mathts-'));
const path = join(dir, 'area.mdz');
const file = createDocument(path, 'cells: [{ id: area, code: "6 * 7" }]');
file.format; // => 'mdz'
file.preview?.includes('6 * 7'); // => true
fs.rmSync(dir, { recursive: true });
```

## See Also

Use [`readDocument`](readDocument.md) to open an existing file and
[`saveDocument`](saveDocument.md) to apply changes.
