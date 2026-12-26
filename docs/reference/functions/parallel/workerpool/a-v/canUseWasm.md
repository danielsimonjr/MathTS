# canUseWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
canUseWasm(): boolean
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`isSharedBuffer`](isSharedBuffer.md)
<!-- END GENERATED -->

Whether the process has a WebAssembly engine.

## Details

- `canUseWasm()` is synchronous and answers for the current runtime, so configuration code can decide before any pool is built.
- It reads only the presence of the `WebAssembly` global. It does not load a module and does not initialize the worker task queue; [`initWorkerWasm`](initWorkerWasm.md) records the initialized state.
- A runtime without WebAssembly still runs every task on the JavaScript kernels, so a `false` answer is a degradation, not an error.

## Examples

### Basic Examples

```ts
canUseWasm(); // => true
```

## See Also

[`initWorkerWasm`](initWorkerWasm.md) records the feature status and [`isWorkerWasmAvailable`](isWorkerWasmAvailable.md) reads it.
