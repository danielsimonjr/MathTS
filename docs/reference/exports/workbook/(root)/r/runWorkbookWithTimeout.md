# runWorkbookWithTimeout

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/timeout-runner.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/timeout-runner.ts)

**Surfaces:** package root

**Usage**

```ts
function runWorkbookWithTimeout(
  source: string,
  options: RunWorkbookWithTimeoutOptions
): Promise<SerializedRunResult>;
```

<!-- END GENERATED -->

Run a workbook from its `.mtsw` source in a worker thread with a hard wall-clock timeout.

## Details

- Pass the workbook source text and a wall-clock budget in milliseconds. The returned report records each cell’s status and serializes its output as text.
- `options.timeoutMs` must be an integer from `1` through `2147483647`. An invalid budget rejects with a `RangeError` before starting a worker.
- The budget includes startup and parsing. Exceeding it rejects with a `WorkbookTimeoutError`. A separate Node worker allows the caller to interrupt even a synchronous calculation.
- The runner requests worker termination on success, failure or timeout.

## Examples

### Basic Examples

Run a single calculation with a 30-second budget.

```ts
const source = 'version: "1.0"\ncells:\n  - id: total\n    code: 2 + 3';
const report = await runWorkbookWithTimeout(source, { timeoutMs: 30000 });
report.ok; // => true
report.cells[0].output; // => '5'
```

### Possible Issues

```ts
const invalid = await runWorkbookWithTimeout('', { timeoutMs: 0 }).catch(
  (error) => error instanceof RangeError
);
invalid; // => true
```

## See Also

[`createExecutor`](../../execution/c-h/createExecutor.md) runs a workbook in this thread with an event stream and no timeout.

`WorkbookExecutor#runReport` is the same continue-on-error report without a worker or a time budget.
