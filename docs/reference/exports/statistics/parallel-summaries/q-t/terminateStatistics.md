# terminateStatistics

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/collection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/collection.ts)

**Surfaces:** functions export

**Usage**

```ts
function terminateStatistics(): Promise<void>;
```

**See Also:** [`initializeStatistics`](../i-p/initializeStatistics.md)
<!-- END GENERATED -->

Terminates the worker pool the parallel statistics functions run on.

## Details

- Waiting on `terminateStatistics()` stops the pool workers and frees their resources; call `initializeStatistics()` before dispatching more work.
- It returns `Promise<void>`.
- The matching setup is [`initializeStatistics`](../i-p/initializeStatistics.md).

## Examples

### Basic Examples

Wait for the summary to finish before shutting down. The `finally` block also releases workers if the computation fails.

```ts
await initializeStatistics();
let total;
try {
  total = await parallelStatSum([2, 4, 6]);
} finally {
  await terminateStatistics();
}
total; // => 12
```

## See Also

[`initializeStatistics`](../i-p/initializeStatistics.md) brings the pool up.
