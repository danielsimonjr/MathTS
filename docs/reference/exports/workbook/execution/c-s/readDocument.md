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

For a `.mdz` file, this checks the MathTS profile, digests, graph and generated
preview. An invalid archive produces an error. A valid digest alone cannot
authenticate an author or confirm cached answers.

The `sha256` field covers the complete file. Compare `sourceSha256` to check
whether two files contain identical YAML. Use `parseWorkbook(file.content)`
for YAML diagnostics and the editable model.

## Examples

Inspect the workbook created in [`createDocument`](createDocument.md) and
read the expression behind the first cell.

```ts
const file = readDocument('area.mdz');
const result = parseWorkbook(file.content);
result.workbook?.cells[0]?.content; // => '6 * 7'
```

## See Also

Pass the snapshot to [`saveDocument`](saveDocument.md) to detect concurrent
edits. Use [`extractWorkbook`](../../document/a-t/extractWorkbook.md) to recover
the original source directly from archive bytes.
