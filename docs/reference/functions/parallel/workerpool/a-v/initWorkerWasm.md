# initWorkerWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
function initWorkerWasm(): Promise<WasmFeatureStatus | null>;
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`isSharedBuffer`](isSharedBuffer.md)
<!-- END GENERATED -->

Initializes the WASM support of the worker task queue and reports the feature status.

## Details

- `initWorkerWasm()` records the process-global status of the four features (`hasWebAssembly`, `hasSharedArrayBuffer`, `hasAtomics`, `hasWASMThreads`) and returns it. Later calls return the same object without recomputing, so the state is read once.
- `hasWASMThreads` is `true` only when a WASM module can be shared with a worker thread, that is when both WebAssembly and shared memory are available.
- The function always succeeds: it falls back to the plain feature answer when WASM support is absent, and [`getWasmFeatures`](getWasmFeatures.md) reads the recorded state afterwards.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const features = await initWorkerWasm();
// the object hasWASMThreads is true when WebAssembly and shared memory are both available.
```

## See Also

[`getWasmFeatures`](getWasmFeatures.md) reads the recorded status, and [`isWorkerWasmAvailable`](isWorkerWasmAvailable.md) answers before and after initialization.
