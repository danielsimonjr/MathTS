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

The destination selects the format. Use a `.mdz` suffix for a verified archive
with a static Markdown preview or `.mtsw` for a text workbook. The returned
`DocumentFile` includes the file path, the exact source bytes and the hash of
the file on disk.

Creation fails if the destination already exists. Set `overwrite` to `true`
only to replace an existing document with a new one. To keep its identity and
detect another editor's changes, read the file and use `saveDocument` instead.

## Examples

In a fresh directory, package a calculation and inspect its source.

```ts
const file = createDocument('area.mdz', 'cells: [{ id: area, code: "6 * 7" }]');
file.format; // => 'mdz'
file.preview?.includes('6 * 7'); // => true
```

## See Also

Use [`readDocument`](readDocument.md) to open an existing file and
[`saveDocument`](saveDocument.md) to apply changes.
