# serializeWorkbook

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/parser.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/parser.ts)

**Surfaces:** package root

**Usage**

```ts
serializeWorkbook(workbook: Workbook): string
```

**See Also:** [`detectCellType`](detectCellType.md) · [`parseWorkbook`](parseWorkbook.md) · [`stripOutputs`](stripOutputs.md)
<!-- END GENERATED -->

Serialize a workbook to YAML that round-trips through `parseWorkbook`.

## Details

- `serializeWorkbook(workbook)` writes `version`, `metadata`, `runtime` and `cells` exactly: each cell keeps its id, type key, content, `depends_on`, metadata, `output` and `error`, and the cell metadata never clobbers a structural key.
- A workbook whose runtime is missing its fields is written with the defaults: `engine: mathts`, `execution: reactive`, and the `timeout` only when it is set.
- Persisted outputs are best-effort: plain primitives, arrays and objects round-trip exactly, and an exotic class instance serializes to its plain shape.
- The call throws when the workbook has no `cells` array. The YAML is written with no line wrap.

## Examples

### Basic Examples

```ts
const wb = {
  version: '1.0',
  metadata: { title: 'Demo' },
  runtime: { engine: 'mathts', execution: 'reactive' },
  cells: [{ id: 'a', type: 'code', content: '1 + 1' }],
};
const yaml = serializeWorkbook(wb);
yaml; // => 'version: "1.0"\nmetadata:\n  title: Demo\nruntime:\n  engine: mathts\n  execution: reactive\ncells:\n  - code: 1 + 1\n    id: a\n'
```

### Scope

The output parses back to an equal workbook:

```ts
const wb = parseWorkbook(
  'version: "1.0"\nmetadata:\n  title: Demo\ncells:\n  - id: a\n    code: "1 + 1"'
).workbook;
parseWorkbook(serializeWorkbook(wb)).success; // => true
```

A workbook with no `cells` array throws:

```ts
(() => {
  try {
    serializeWorkbook({ version: '1.0', metadata: {}, runtime: {} });
  } catch (e) {
    return e.message;
  }
})(); // => 'serializeWorkbook: invalid workbook (missing "cells" array)'
```

## See Also

[`parseWorkbook`](parseWorkbook.md) reads the YAML back. [`stripOutputs`](stripOutputs.md) removes the cached results before a save.
