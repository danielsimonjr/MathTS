# isAtomicsAvailable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/wasm/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/wasm/detect.ts)

**Surfaces:** package root

**Usage**

```ts
isAtomicsAvailable(): boolean
```

**See Also:** [`clearFeatureCache`](clearFeatureCache.md) · [`detectWasmFeatures`](detectWasmFeatures.md) · [`getCachedFeatures`](getCachedFeatures.md) · [`isSharedMemoryAvailable`](isSharedMemoryAvailable.md) · [`isWasmAvailable`](isWasmAvailable.md)
<!-- END GENERATED -->

Synchronously tell whether the `Atomics` API exists in this runtime.

## Details

- One `typeof` check of the global; it reports the API surface and not that a particular memory layout can use it.
- Together with [`isSharedMemoryAvailable`](isSharedMemoryAvailable.md) it decides the `threads` feature of [`detectWasmFeatures`](detectWasmFeatures.md), which needs both.
- Always synchronous, so a caller can gate a code path without touching the feature cache.

## Examples

### Basic Examples

```ts
isAtomicsAvailable(); // => true
```

## See Also

[`isSharedMemoryAvailable`](isSharedMemoryAvailable.md), [`detectWasmFeatures`](detectWasmFeatures.md), [`isWasmAvailable`](isWasmAvailable.md).
