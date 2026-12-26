# isWorkerWasmAvailable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
isWorkerWasmAvailable(): boolean
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md)
<!-- END GENERATED -->

Whether the WASM task queue of the worker pool is available.

## Details

- `isWorkerWasmAvailable()` reads the recorded feature status of [`initWorkerWasm`](initWorkerWasm.md) when it exists, and falls back to [`canUseWasm`](canUseWasm.md) before any initialization, so it answers before and after initialization alike.
- A `true` answer says an engine exists, not that a worker bundle was found; [resolveDefaultWorkerScript](resolveDefaultWorkerScript.md) reports the script side of the queue.

## Examples

### Basic Examples

```ts
isWorkerWasmAvailable(); // => true
```

## See Also

[`initWorkerWasm`](initWorkerWasm.md) records the status and [`canUseWasm`](canUseWasm.md) answers the plain engine question.
