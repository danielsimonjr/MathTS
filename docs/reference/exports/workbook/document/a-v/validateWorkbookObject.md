# validateWorkbookObject

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/parser.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/parser.ts)

**Surfaces:** package root

**Usage**

```ts
validateWorkbookObject(input: unknown): ParseResult
```

**See Also:** [`detectCellType`](detectCellType.md) · [`isV2Version`](isV2Version.md) · [`parseWorkbook`](parseWorkbook.md) · [`parseWorkbookDocument`](parseWorkbookDocument.md) · [`serializeWorkbook`](serializeWorkbook.md) · [`stripOutputs`](stripOutputs.md)
<!-- END GENERATED -->

Check an in-memory workbook and return its normalized cells, warnings and errors.

## Details

- `validateWorkbookObject(input)` accepts cells with `id`, `type`, `content` and optional `dependsOn` fields. It checks the model directly, without writing YAML or executing code.
- Cell identifiers must be unique, dependencies must refer to existing cells, and the cell type must be available for the declared version.
- A successful result includes the normalized `workbook`. A failed result includes `errors`. Use [`validateChartSpecs`](validateChartSpecs.md) to check visualization content separately.

## Examples

### Basic Examples

Prepare a version 2 workbook containing a tensor expression. Inspect the default execution mode before running it.

```ts
const result = validateWorkbookObject({
  version: '2.0',
  cells: [{ id: 'trace', type: 'tensor', content: 'A_ii' }],
});
result.success; // => true
result.workbook?.runtime.execution; // => 'reactive'
```

### Possible Issues

Catch a missing dependency while assembling a workbook in memory.

```ts
const result = validateWorkbookObject({
  cells: [{ id: 'area', type: 'code', content: 'side^2', dependsOn: ['side'] }],
});
result.success; // => false
result.errors; // => ['Cell "area": depends_on references unknown cell "side"']
```

## See Also

[`parseWorkbookDocument`](parseWorkbookDocument.md) reads cells in YAML mapping form. [`detectCycles`](detectCycles.md) checks a dependency graph for circular references.
