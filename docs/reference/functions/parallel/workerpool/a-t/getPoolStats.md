# getPoolStats

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
getPoolStats(): PoolStats
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`initializePool`](initializePool.md)
<!-- END GENERATED -->

Reports the worker and task counts of the global worker pool.

## Details

- Returns a `PoolStats` object: `totalWorkers`, `busyWorkers`, `idleWorkers`, `pendingTasks` and `activeTasks`.
- The report reads the global `MathWorkerPool`. A pool that was never initialized reports zero in every field; [`initializePool`](initializePool.md) starts the workers and the counts grow from then on.
- The counts are the state at the moment of the call: `idleWorkers` plus `busyWorkers` equals `totalWorkers`, and `pendingTasks` counts the tasks waiting for a worker.

## Examples

### Basic Examples

```ts
// A pool that was never initialized reports zero across the board:
getPoolStats(); // => { totalWorkers: 0, busyWorkers: 0, idleWorkers: 0, pendingTasks: 0, activeTasks: 0 }
```

## See Also

[`initializePool`](initializePool.md) starts the workers the report counts, and [`getCapabilities`](getCapabilities.md) reports the runtime instead of the pool.
