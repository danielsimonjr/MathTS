# createDefaultCellRegistry

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/cell-registry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/cell-registry.ts)

**Surfaces:** package root

**Usage**

```ts
createDefaultCellRegistry(): CellHandlerRegistry
```

**See Also:** [`clearExpressionCache`](clearExpressionCache.md) · [`compileExpressionCached`](compileExpressionCached.md) · [`getExpressionCacheSize`](getExpressionCacheSize.md)
<!-- END GENERATED -->

Create a registry containing the built-in handlers for all nine workbook cell types.

## Details

- `createDefaultCellRegistry()` returns a fresh registry. Use `has(type)` to check for a handler, `get(type)` to look it up, or `list()` to enumerate the supported types.
- The registry includes `tensor`, `import` and `export`. Using these cell types in a document requires version 2.
- `register(handler)` replaces the handler for its type in this registry. Pass the registry to an executor to use it for that workbook.

## Examples

### Basic Examples

Check whether tensor cells have a handler.

```ts
const registry = createDefaultCellRegistry();
registry.has('tensor'); // => true
registry.get('code') === codeCellHandler; // => true
```

### Applications

Preview the source of a code cell by replacing its handler in one executor.

```ts
const registry = createDefaultCellRegistry();
registry.register({ type: 'code', execute: (cell) => cell.content });
const parsed = parseWorkbook('cells: [{ id: area, code: "6 * 7" }]');
if (!parsed.workbook) throw new Error('Invalid workbook');
const executor = createExecutor(parsed.workbook, { registry });
const report = await executor.runReport();
report.cells[0]?.output; // => '6 * 7'
createDefaultCellRegistry().get('code') === codeCellHandler; // => true
```

## See Also

[`createExecutor`](createExecutor.md) runs cells with the selected handlers. The built-in code handler uses [`compileExpressionCached`](compileExpressionCached.md) to reuse compiled expressions.
