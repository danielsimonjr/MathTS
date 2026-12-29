# createExecutor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/executor.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/executor.ts)

**Surfaces:** package root

**Usage**

```ts
createExecutor(workbook: Workbook, options?: WorkbookExecutorOptions): WorkbookExecutor
```

<!-- END GENERATED -->

Create a `WorkbookExecutor` for a workbook.

## Details

- `createExecutor(workbook, options?)` returns a new `WorkbookExecutor` that indexes the cells and builds the dependency graph at construction. Build a new executor after changing the cell list or dependencies.
- Use `options.registry` to supply cell handlers, `options.backend` to request a compute backend and `options.importResolver` to resolve local imports. Without a resolver, the built-in version 2.0 import handler returns a descriptor with `resolved: false` and reads no file.
- `runReport({ parallel: true })` runs independent cells in groups. Each group waits for its prerequisites, and the report follows dependency order.
- The executor runs the cells in dependency order. `runAll()` streams events, throws on the first cell error, and emits `workbook:complete`; `runReport()` is the continue-on-error form that returns a structured run report and never throws on a cell failure.
- A cell reads the result of each direct dependency by the dependency's cell id, as a variable in the cell's content. Non-transitive by design: a dependency of a dependency is not injected.
- Code cells evaluate through the MathTS expression engine, and test cells must evaluate to a boolean. The result of a run is also readable per cell with `getOutput`.

## Examples

### Basic Examples

```ts
const wb = parseWorkbook('version: "1.0"\ncells:\n  - id: a\n    code: 1 + 1').workbook;
const executor = createExecutor(wb);
executor instanceof WorkbookExecutor; // => true
executor.getOutput('a'); // => undefined
```

### Scope

The executor holds the workbook's cells and its dependency graph:

```ts
const wb = parseWorkbook('version: "1.0"\ncells:\n  - id: a\n    code: 1 + 1').workbook;
const executor = createExecutor(wb);
executor.seedOutputs(new Map([['a', 2]]));
executor.getOutput('a'); // => 2
```

### Applications

Inspect an import declaration without opening the file it names.

```ts
const source = 'version: "2.0"\ncells: [{ id: lib, import: "./constants.mtsw" }]';
const executor = createExecutor(parseWorkbook(source).workbook, { backend: 'js' });
const report = await executor.runReport();
report.ok; // => true
executor.getOutput('lib'); // => { from: './constants.mtsw', symbols: [], resolved: false }
```

Run one target with its prerequisites. The second cell reads the first result by its cell ID.

```ts
const source =
  'version: "1.0"\ncells:\n  - id: a\n    code: 1 + 1\n  - id: b\n    code: a * 3\n    depends_on: [a]';
const executor = createExecutor(parseWorkbook(source).workbook);
const report = await executor.runReport({ only: 'b' });
report.cells.map((cell) => cell.id); // => ['a', 'b']
executor.getOutput('b'); // => 6
```

## See Also

[`handleRequest`](handleRequest.md) routes JSON-RPC requests for a workbook session. [`runWorkbookWithTimeout`](<../../(root)/r/runWorkbookWithTimeout.md>) runs the report form in a worker thread with a hard timeout.
