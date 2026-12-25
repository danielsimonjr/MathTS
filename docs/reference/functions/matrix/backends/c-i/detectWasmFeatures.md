# detectWasmFeatures

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/wasm/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/wasm/detect.ts)

**Surfaces:** package root

**Usage**

```ts
function detectWasmFeatures(): Promise<WasmFeatures>;
```

**See Also:** [`clearFeatureCache`](clearFeatureCache.md) · [`getCachedFeatures`](getCachedFeatures.md) · [`isAtomicsAvailable`](isAtomicsAvailable.md) · [`isSharedMemoryAvailable`](isSharedMemoryAvailable.md) · [`isWasmAvailable`](isWasmAvailable.md)
<!-- END GENERATED -->

Detect the WebAssembly features of this runtime and cache the result.

## Details

- Returns `Promise<WasmFeatures>`; the record reports `webAssembly`, `simd`, `sharedMemory`, `atomics`, `threads` (shared memory with atomics), `bulkMemory`, `referenceTypes`, `exceptions` and `tailCall`.
- Each binary feature is detected by compiling a minimal probe module, so the answer describes this engine, not a capability table.
- The record is cached after the first run; [`clearFeatureCache`](clearFeatureCache.md) forces a re-run. Without WebAssembly at all the promise resolves to an all-`false` record.

## Examples

### Basic Examples

```ts
clearFeatureCache();
getCachedFeatures() === null; // => true
// const features = await detectWasmFeatures();
// features.webAssembly; // true in every WebAssembly-capable runtime
```

## See Also

[`isWasmAvailable`](isWasmAvailable.md), [`getCachedFeatures`](getCachedFeatures.md), [`clearFeatureCache`](clearFeatureCache.md).
