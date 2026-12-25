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

- `runWorkbookWithTimeout(source, options)` parses and runs the workbook in a `worker_threads` worker, exactly like `WorkbookExecutor#runReport`: the run is a continue-on-error report.
- `options.timeoutMs` is the wall-clock budget in milliseconds. It must be an integer from 1 to 2147483647; any other value rejects with a `RangeError` before the worker starts.
- A run that exceeds the budget rejects with a `WorkbookTimeoutError`, and the worker is terminated. Termination kills the worker's V8 isolate, so it interrupts a synchronous, CPU-bound cell that a timer on the calling thread could never stop.
- The worker is terminated before the promise settles, on timeout, on success, and on error, so no open worker handle keeps the process alive.
- The serialized result carries plain data only: see `SerializedRunResult`.

## Examples

### Basic Examples

```ts
typeof runWorkbookWithTimeout; // => 'function'
```

Every call returns a promise, so a check on the value of a call is written in prose in this section.

### Scope

`runWorkbookWithTimeout("", { timeoutMs: 0 })` rejects before the worker starts. The rejection carries the message `runWorkbookWithTimeout: timeoutMs must be an integer from 1 to 2147483647`. The caller awaits the promise and catches the `RangeError`.

## See Also

[`createExecutor`](../../execution/c-h/createExecutor.md) runs a workbook in this thread with an event stream and no timeout.

`WorkbookExecutor#runReport` is the same continue-on-error report without a worker or a time budget.
