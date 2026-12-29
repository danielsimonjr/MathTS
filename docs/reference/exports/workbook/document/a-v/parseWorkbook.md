# parseWorkbook

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/parser.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/parser.ts)

**Surfaces:** package root

**Usage**

```ts
parseWorkbook(content: string): ParseResult
```

**See Also:** [`detectCellType`](detectCellType.md) · [`isV2Version`](isV2Version.md) · [`parseWorkbookDocument`](parseWorkbookDocument.md) · [`serializeWorkbook`](serializeWorkbook.md) · [`stripOutputs`](stripOutputs.md) · [`validateWorkbookObject`](validateWorkbookObject.md)
<!-- END GENERATED -->

Parse a workbook from `.mtsw` YAML source and return a parse result.

## Details

- `parseWorkbook(content)` reads the workbook YAML document and returns a `ParseResult`: `success`, `workbook` (when the parse succeeds), and the lists `errors` and `warnings` when they hold a message.
- The workbook mapping carries `version`, `metadata`, `runtime` and `cells`. `version` defaults to `'1.0'`; `runtime` defaults to `{ engine: 'mathts', execution: 'reactive' }` and accepts `execution` `'reactive'`, `'sequential'`, or `'manual'`; empty content gives a failed result with the error `Empty workbook content`.
- Each cell carries an `id` and one type key whose value supplies the content. Version 1.0 supports `code`, `markdown`, `data`, `test`, `equation` and `visualization`. Version 2.0 also supports `tensor`, `import` and `export`.
- In version 1.0, `import` and `display` alongside a supported type remain custom metadata. In version 2.0, `import` is a type key and `display` must be a mapping. Rename any legacy fields that would conflict before upgrading a workbook.
- In version 2.0, `runtime.backend` accepts `js`, `wasm` or `webgpu`, `runtime.parallel` takes a boolean and `runtime.coordinates` takes a list of nonempty names.
- Every cell id must be an identifier (`[A-Za-z_][A-Za-z0-9_]*`) and unique, and each `depends_on` entry must name an existing cell.
- Non-structural keys of a cell go to its `metadata`, and `output` with `error` are read back as cached results. Keys like `__proto__` are rejected as prototype pollution, and the YAML parser itself runs with the hardened core-schema options.

## Examples

### Basic Examples

```ts
const result = parseWorkbook(
  'version: "1.0"\nmetadata:\n  title: Demo\ncells:\n  - id: a\n    code: "1 + 1"\n  - id: b\n    code: a\n    depends_on: [a]'
);
result.success; // => true
result.workbook.cells.length; // => 2
result.workbook.metadata.title; // => 'Demo'
```

### Scope

An invalid cell reports the problems instead of throwing:

```ts
const result = parseWorkbook('version: "1.0"\ncells:\n  - id: a\n    code: "1"\n    markdown: x');
result.success; // => false
result.errors; // => ['Cell "a": multiple type keys (markdown, code)']
```

Version 1.0 rejects a tensor cell during parsing.

```ts
const result = parseWorkbook('version: "1.0"\ncells:\n  - id: a\n    tensor: [1, 2, 3]');
result.success; // => false
result.errors[0]; // => 'Cell "a": type \'tensor\' is reserved but not yet supported (supported: code, markdown, data, test, equation, visualization)'
```

Version 2.0 accepts a tensor cell and keeps its display settings separate from its content.

```ts
const result = parseWorkbook(
  'version: "2.0"\ncells:\n  - id: a\n    tensor: "values: [1, 2, 3]"\n    display: { precision: 3 }'
);
result.success; // => true
result.workbook.cells[0].type; // => 'tensor'
result.workbook.cells[0].display.precision; // => 3
```

Without a version, the parser preserves legacy annotations.

```ts
const result = parseWorkbook('cells: [{ id: a, code: "1", import: notes, display: compact }]');
result.workbook.version; // => '1.0'
result.workbook.cells[0].metadata.import; // => 'notes'
result.workbook.cells[0].metadata.display; // => 'compact'
```

A workbook with no cells parses with a warning:

```ts
const result = parseWorkbook('version: "1.0"');
result.success; // => true
result.warnings; // => ['Workbook has no cells']
```

## See Also

[`serializeWorkbook`](serializeWorkbook.md) writes a workbook back to YAML. [`detectCellType`](detectCellType.md) resolves the type key of one cell. [`stripOutputs`](stripOutputs.md) removes the cached results of a parsed workbook.
