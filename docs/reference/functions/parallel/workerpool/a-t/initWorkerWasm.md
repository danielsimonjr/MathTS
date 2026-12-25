# initWorkerWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
function initWorkerWasm(): Promise<WasmFeatureStatus | null>;
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initializePool`](initializePool.md)
<!-- END GENERATED -->

Collects the WASM feature report for the worker pool.

## Details

- Returns a `Promise<WasmFeatureStatus | null>`: `{ hasWebAssembly, hasSharedArrayBuffer, hasAtomics, hasWASMThreads }`.
- The first call detects the features synchronously and stores the report; every later call resolves with the stored report, so the fields never flip within a process. `hasWASMThreads` is true only when both WASM and `SharedArrayBuffer` are available, the combination the WASM task queue needs.
- The report is a fallback posture, not a load: WASM support improves worker-kernel performance when the runtime offers it, and the pool runs the JavaScript kernels otherwise.

## Examples

### Basic Examples

The doc-test does not await the promise, so this page carries no `ts` example. In a caller that awaits:

```ts
// const features = await initWorkerWasm();
// features.hasWebAssembly
// expected: true on Node and modern browsers
```

## See Also

[`getWasmFeatures`](getWasmFeatures.md) reads the stored report, and [`isWorkerWasmAvailable`](isWorkerWasmAvailable.md) collapses it to a boolean.
