# isSharedMemoryAvailable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/wasm/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/wasm/detect.ts)

**Surfaces:** package root

**Usage**

```ts
isSharedMemoryAvailable(): boolean
```

**See Also:** [`clearFeatureCache`](clearFeatureCache.md) · [`detectWasmFeatures`](detectWasmFeatures.md) · [`getCachedFeatures`](getCachedFeatures.md) · [`isAtomicsAvailable`](isAtomicsAvailable.md) · [`isWasmAvailable`](isWasmAvailable.md)
<!-- END GENERATED -->

Synchronously tell whether `SharedArrayBuffer` exists in this runtime.

## Details

- One `typeof` check of the global. Cross-origin isolation can keep the constructor present while page-level policy blocks shared memory, so a `true` is still a surface check and not a guarantee.
- With [`isAtomicsAvailable`](isAtomicsAvailable.md), it decides the `threads` feature of [`detectWasmFeatures`](detectWasmFeatures.md): WASM threads need shared memory and atomics together.

## Examples

### Basic Examples

```ts
isSharedMemoryAvailable(); // => true
```

## See Also

[`isAtomicsAvailable`](isAtomicsAvailable.md), [`detectWasmFeatures`](detectWasmFeatures.md), [`isWasmAvailable`](isWasmAvailable.md).
