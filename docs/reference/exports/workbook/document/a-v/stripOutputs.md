# stripOutputs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/parser.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/parser.ts)

**Surfaces:** package root

**Usage**

```ts
stripOutputs(workbook: Workbook): Workbook
```

**See Also:** [`detectCellType`](detectCellType.md) · [`isV2Version`](isV2Version.md) · [`parseWorkbook`](parseWorkbook.md) · [`parseWorkbookDocument`](parseWorkbookDocument.md) · [`serializeWorkbook`](serializeWorkbook.md) · [`validateWorkbookObject`](validateWorkbookObject.md)
<!-- END GENERATED -->

Strip the cached outputs and errors from a workbook and return a new workbook.

## Details

- `stripOutputs(workbook)` returns a new workbook whose every cell carries `output: undefined` and `error: undefined`; the input workbook does not change. Each cell keeps its id, type, content, dependencies and metadata.
- Use it before writing a workbook to version control, so the computed results of one run do not land in the file.

## Examples

### Basic Examples

```ts
const wb = {
  version: '1.0',
  metadata: {},
  runtime: { engine: 'mathts', execution: 'reactive' },
  cells: [{ id: 'a', type: 'code', content: '1', output: 7 }],
};
const stripped = stripOutputs(wb);
stripped.cells[0].output; // => undefined
wb.cells[0].output; // => 7
```

### Scope

An already-clean workbook strips to the same cells:

```ts
const wb = parseWorkbook('version: "1.0"\ncells:\n  - id: a\n    code: "1"').workbook;
const stripped = stripOutputs(wb);
stripped.cells.length; // => 1
stripped.cells[0].content; // => '1'
```

## See Also

[`serializeWorkbook`](serializeWorkbook.md) writes the workbook to YAML.
