# getWasmFeatures

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
getWasmFeatures(): WasmFeatureStatus | null
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`initializePool`](initializePool.md)
<!-- END GENERATED -->

Reads the stored WASM feature report.

## Details

- Returns the `WasmFeatureStatus` stored by [`initWorkerWasm`](initWorkerWasm.md), or `null` when that call has not run in the process. The stored object is shared: later calls return the first report.
- The fields are `hasWebAssembly`, `hasSharedArrayBuffer`, `hasAtomics` and `hasWASMThreads`; the last is true only when both WASM and `SharedArrayBuffer` are available.

## Examples

### Basic Examples

```ts
// Before any initWorkerWasm call the report is null:
getWasmFeatures(); // => null
```

## See Also

[`initWorkerWasm`](initWorkerWasm.md) stores the report, and [`isWorkerWasmAvailable`](isWorkerWasmAvailable.md) collapses it to a boolean.
