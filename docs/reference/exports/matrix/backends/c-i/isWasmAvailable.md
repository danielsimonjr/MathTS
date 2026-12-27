# isWasmAvailable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/wasm/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/wasm/detect.ts)

**Surfaces:** package root

**Usage**

```ts
isWasmAvailable(): boolean
```

**See Also:** [`clearFeatureCache`](clearFeatureCache.md) · [`detectWasmFeatures`](detectWasmFeatures.md) · [`getCachedFeatures`](getCachedFeatures.md) · [`isAtomicsAvailable`](isAtomicsAvailable.md) · [`isSharedMemoryAvailable`](isSharedMemoryAvailable.md)
<!-- END GENERATED -->

Synchronously tell whether `WebAssembly` exists in this runtime.

## Details

- The basic check behind the WASM tier of the package: a `typeof` check of the `WebAssembly` global.
- It is synchronous and independent of the feature cache, so it never compiles a probe module — the full feature record comes from [`detectWasmFeatures`](detectWasmFeatures.md).
- A `false` answer means the WASM backends cannot load; the package then always runs the JS backend.

## Examples

### Basic Examples

```ts
isWasmAvailable(); // => true
```

## See Also

[`detectWasmFeatures`](detectWasmFeatures.md), [`isAtomicsAvailable`](isAtomicsAvailable.md), [`isSharedMemoryAvailable`](isSharedMemoryAvailable.md).
