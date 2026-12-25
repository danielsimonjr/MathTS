# terminatePool

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
function terminatePool(force?: boolean): Promise<void>;
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md)
<!-- END GENERATED -->

Terminates the global worker pool.

## Details

- `terminatePool(force = false)` awaits `mathWorkerPool.terminate(force)`: the workers finish their current tasks and then stop unless `force` kills them at once.
- After termination the worker and task counts of [`getPoolStats`](getPoolStats.md) return to zero, and a later [`initializePool`](initializePool.md) starts the pool again. The doc-test does not await promises, so this page carries no `ts` example.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// await terminatePool();
// getPoolStats().totalWorkers
// expected: 0 after the workers stop
```

## See Also

[`initializePool`](initializePool.md) starts the pool again, and [`getPoolStats`](getPoolStats.md) reports the counts before and after.
