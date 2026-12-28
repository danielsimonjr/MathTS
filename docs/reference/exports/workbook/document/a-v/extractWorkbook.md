# extractWorkbook

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/mdz.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/mdz.ts)

**Surfaces:** package root

**Usage**

```ts
extractWorkbook(archive: Uint8Array): Buffer
```

**See Also:** [`packWorkbook`](packWorkbook.md)
<!-- END GENERATED -->

Recover the original MathTS YAML bytes from an MDZ workbook without running cells.

## Details

The reader checks the ZIP layout, profile, permissions, byte counts and both
SHA-256 digests. It validates the version 1.0 YAML and compares the regenerated preview
with the stored Markdown. An invalid or unsupported distribution throws an error.
The archive is unsigned. Inspect the source before running a recovered workbook.

## Examples

Recover comments and line endings exactly, including the final line break.

```ts
const original = Buffer.from('# Notes\r\ncells: []\r\n');
const recovered = extractWorkbook(packWorkbook(original));
recovered.equals(original); // => true
```

## See Also

Use [`packWorkbook`](packWorkbook.md) to create a distribution.
Use [`parseWorkbook`](parseWorkbook.md) to inspect the recovered YAML as text.
