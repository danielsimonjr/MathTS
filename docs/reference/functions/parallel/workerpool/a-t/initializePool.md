# initializePool

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
function initializePool(config?: Partial<WorkerPoolConfig>): Promise<MathWorkerPool>;
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md)
<!-- END GENERATED -->

Initializes the global worker pool.

## Details

- `initializePool(config?)` applies a partial `WorkerPoolConfig` to the global `MathWorkerPool`, calls its `initialize`, and returns the pool instance.
- The config fields are `enabled`, `minWorkers`, `maxWorkers`, `parallelThreshold`, `chunkSize`, `workerType`, `idleTimeout`, `taskTimeout`, `workerScript` and `eagerInit`. An omitted config keeps the current configuration; the fields already in effect stay.
- `eagerInit` pre-spawns the workers during `initialize` to remove the cold start from the first task; the default is lazy spawning at the first parallel task.
- Subsequent calls re-apply the config and are safe after `terminatePool`. The doc-test does not await promises, so this page carries no `ts` example.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const pool = await initializePool({ minWorkers: 2, maxWorkers: 4 });
// getPoolStats().totalWorkers
// expected: 4 once the workers are up
```

## See Also

[`terminatePool`](terminatePool.md) stops the pool, and [`getPoolStats`](getPoolStats.md) reports the running worker counts.
