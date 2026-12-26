# getWasmFeatures

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
getWasmFeatures(): WasmFeatureStatus | null
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`isSharedBuffer`](isSharedBuffer.md)
<!-- END GENERATED -->

Returns the WASM feature status of the worker task queue.

## Details

- `getWasmFeatures()` returns `null` before any initialization, and after [`initWorkerWasm`](initWorkerWasm.md) the status object with the fields `hasWebAssembly`, `hasSharedArrayBuffer`, `hasAtomics` and `hasWASMThreads`.
- The status is process-global state: its fields come from [`canUseWasm`](canUseWasm.md) and [`canUseSharedMemory`](canUseSharedMemory.md) at initialization time and never refresh.

## Examples

### Basic Examples

The feature probe is optional. Check for `null` before accessing the cached record.

```ts
const status = getWasmFeatures();
status === null || typeof status.hasWebAssembly === 'boolean'; // => true
```

### Properties and Relations

After initialization both calls refer to the same record.

```ts
const features = await initWorkerWasm();
getWasmFeatures() === features; // => true
```

## See Also

[`initWorkerWasm`](initWorkerWasm.md) records the status, and [`canUseWasm`](canUseWasm.md) answers the plain engine question.
