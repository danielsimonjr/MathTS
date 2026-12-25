# getPoolStats

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
getPoolStats(): PoolStats
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`isSharedBuffer`](isSharedBuffer.md)
<!-- END GENERATED -->

Reports the counts of workers and tasks of the global worker pool.

## Details

- `getPoolStats()` reads the shared `MathWorkerPool` instance of the package and returns `{ totalWorkers, busyWorkers, idleWorkers, pendingTasks, activeTasks }`.
- The counts come from the live pool object. Before any initialization the pool holds no workers, so every count reads `0`; after [`initializePool`](../../../arithmetic/arith-dispatch/a-l/initializePool.md) the counts follow the configured `minWorkers` / `maxWorkers` and the tasks in flight.

## Examples

### Basic Examples

```ts
const stats = getPoolStats();
stats.totalWorkers; // => 0
stats.pendingTasks; // => 0
stats.activeTasks; // => 0
```

## See Also

[`initializePool`](../../../arithmetic/arith-dispatch/a-l/initializePool.md) starts the pool, and `MathWorkerPool.enhancedStats` adds the performance metrics.
