# getCapabilities

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
getCapabilities(): WorkerpoolCapabilities
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`initializePool`](initializePool.md)
<!-- END GENERATED -->

Reports what the current runtime supports for worker data transfer.

## Details

- Returns a `WorkerpoolCapabilities` object: `sharedArrayBuffer`, `transferable`, `atomics`, `crossOriginIsolated` and `maxWorkers`.
- `sharedArrayBuffer` is `canUseSharedMemory()`; `transferable` is true whenever `ArrayBuffer` exists; `atomics` is true whenever the `Atomics` namespace exists; `crossOriginIsolated` is true only in a cross-origin-isolated browser context (Node reports false).
- `maxWorkers` reads `navigator.hardwareConcurrency` in a browser and the `os.cpus().length` in Node (through `process.getBuiltinModule`, so a bundler sees no bare `os` import); a host without a count reports 4.
- Choose the transfer strategy from the report: `SharedArrayBuffer` for shared memory, `Transferable` for ownership transfer, JSON as the fallback.

## Examples

### Basic Examples

```ts
// Node 22+ reports the host's logical CPU count; the browser fields vary by context.
getCapabilities().atomics; // => true
getCapabilities().transferable; // => true
```

## See Also

[`canUseSharedMemory`](canUseSharedMemory.md) and [`canUseWasm`](canUseWasm.md) are the two single-feature checks, and [`getPoolStats`](getPoolStats.md) reports the running pool instead of the runtime.
