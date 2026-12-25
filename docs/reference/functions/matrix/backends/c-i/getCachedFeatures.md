# getCachedFeatures

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/wasm/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/wasm/detect.ts)

**Surfaces:** package root

**Usage**

```ts
getCachedFeatures(): WasmFeatures | null
```

**See Also:** [`clearFeatureCache`](clearFeatureCache.md) · [`detectWasmFeatures`](detectWasmFeatures.md) · [`isAtomicsAvailable`](isAtomicsAvailable.md) · [`isSharedMemoryAvailable`](isSharedMemoryAvailable.md) · [`isWasmAvailable`](isWasmAvailable.md)
<!-- END GENERATED -->

Return the cached WASM feature record, or `null` before the first detection.

## Details

- Resolves to the same object that [`detectWasmFeatures`](detectWasmFeatures.md) recorded, so a repeated read pays no probe cost.
- `null` before any detection: the cache fills only when `detectWasmFeatures` has run.
- Reading the cache changes nothing; [`clearFeatureCache`](clearFeatureCache.md) is the writer.

## Examples

### Basic Examples

```ts
clearFeatureCache();
getCachedFeatures() === null; // => true
getCachedFeatures() === null; // => true
```

## See Also

[`detectWasmFeatures`](detectWasmFeatures.md), [`clearFeatureCache`](clearFeatureCache.md), [`isWasmAvailable`](isWasmAvailable.md).
