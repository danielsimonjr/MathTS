# isV2Version

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/parser.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/parser.ts)

**Surfaces:** package root

**Usage**

```ts
isV2Version(version: string | number | undefined): boolean
```

**See Also:** [`detectCellType`](detectCellType.md) · [`parseWorkbook`](parseWorkbook.md) · [`parseWorkbookDocument`](parseWorkbookDocument.md) · [`serializeWorkbook`](serializeWorkbook.md) · [`stripOutputs`](stripOutputs.md) · [`validateWorkbookObject`](validateWorkbookObject.md)
<!-- END GENERATED -->

Check whether a workbook version selects the version 2 cell format.

## Details

- `isV2Version(version)` recognizes the number `2` and strings of the form `2`, `2.x` or `2.x.y`, where each component after the decimal point contains one or more digits.
- Surrounding whitespace is ignored. Prefixes such as `v` and suffixes such as `-beta` cause the check to fail.
- The result describes the version alone. A workbook can have a version 2 label and still contain invalid cells.

## Examples

### Basic Examples

Check version values read from YAML as numbers or strings.

```ts
isV2Version(2); // => true
isV2Version(' 2.1.0 '); // => true
isV2Version('1.0'); // => false
```

### Possible Issues

Check a missing version and a release label copied from a package name.

```ts
isV2Version(undefined); // => false
isV2Version('v2.0'); // => false
isV2Version('2.0-beta'); // => false
```

## See Also

[`parseWorkbookDocument`](parseWorkbookDocument.md) applies the version rules to a decoded document. [`validateWorkbookObject`](validateWorkbookObject.md) checks an in-memory workbook.
