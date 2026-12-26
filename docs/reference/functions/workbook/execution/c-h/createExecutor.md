# createExecutor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/executor.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/executor.ts)

**Surfaces:** package root

**Usage**

```ts
createExecutor(workbook: Workbook): WorkbookExecutor
```

<!-- END GENERATED -->

Create a `WorkbookExecutor` for a workbook.

## Details

- `createExecutor(workbook)` returns a new `WorkbookExecutor` that reads the workbook as it is at the call time; a later edit of the workbook object is not seen unless a new executor is built.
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

## See Also

[`handleRequest`](handleRequest.md) routes JSON-RPC 2.0 requests, such as [`run`](../../../functions/numeric/r-2/run.md), at a session that holds an opened workbook. [`runWorkbookWithTimeout`](<../../(root)/r/runWorkbookWithTimeout.md>) runs the report form in a worker thread with a hard timeout.
