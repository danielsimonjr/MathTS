# canUseWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
canUseWasm(): boolean
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`initializePool`](initializePool.md)
<!-- END GENERATED -->

Tests synchronously whether `WebAssembly` is available.

## Details

- Returns `typeof WebAssembly !== 'undefined'`; callable before pool initialization for configuration decisions.
- In Node and modern browsers the answer is true. A runtime without WebAssembly keeps workers on the JavaScript kernels, and [`getWasmFeatures`](getWasmFeatures.md) reports `hasWebAssembly` false.

## Examples

### Basic Examples

```ts
canUseWasm(); // => true
```

## See Also

[`initWorkerWasm`](initWorkerWasm.md) collects this with the shared-memory and atomics checks, and [`getCapabilities`](getCapabilities.md) reports the runtime features as one object.
