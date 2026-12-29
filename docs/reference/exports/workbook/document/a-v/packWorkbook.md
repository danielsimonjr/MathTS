# packWorkbook

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/mdz.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/mdz.ts)

**Surfaces:** package root

**Usage**

```ts
packWorkbook(source: Uint8Array): Buffer
```

**See Also:** [`extractWorkbook`](extractWorkbook.md)
<!-- END GENERATED -->

Package the original UTF-8 YAML bytes and a static Markdown preview in an MDZ workbook.

## Details

The MDZ profile accepts YAML with `version: "1.0"` or no version field.
Keep version 2.0 workbooks in `.mtsw` files. Packing never downgrades a workbook.

Pass the source bytes directly to preserve comments, line endings and cached
results. Review those values before sharing. Packing checks the workbook, its
dependencies and chart references without evaluating cells. Invalid workbooks
and sources over 8 MiB cause an error.

## Examples

Pack a calculation without running it and check the ZIP signature.

```ts
const source = Buffer.from('cells: [{ id: total, code: "6 * 7" }]');
const archive = packWorkbook(source);
archive.subarray(0, 2).toString('ascii'); // => 'PK'
extractWorkbook(archive).equals(source); // => true
```

## See Also

Use [`extractWorkbook`](extractWorkbook.md) to verify a distribution and recover the source.
