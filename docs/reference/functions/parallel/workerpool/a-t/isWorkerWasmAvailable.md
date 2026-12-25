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

Collapses the WASM feature report to a boolean.

## Details

- Returns `wasmFeatures?.hasWebAssembly ?? canUseWasm()`: the stored report's WASM field once [`initWorkerWasm`](initWorkerWasm.md) ran, and the synchronous check before that.
- The pool consults the same stored report; the value never flips within a process because the report is stored on the first call.

## Examples

### Basic Examples

```ts
isWorkerWasmAvailable(); // => true
```

## See Also

[`getWasmFeatures`](getWasmFeatures.md) reads the full report, and [`canUseWasm`](canUseWasm.md) is the pre-init synchronous check.
