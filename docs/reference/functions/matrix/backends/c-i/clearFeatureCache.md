# clearFeatureCache

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/wasm/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/wasm/detect.ts)

**Surfaces:** package root

**Usage**

```ts
clearFeatureCache(): void
```

**See Also:** [`detectWasmFeatures`](detectWasmFeatures.md) · [`getCachedFeatures`](getCachedFeatures.md) · [`isAtomicsAvailable`](isAtomicsAvailable.md) · [`isSharedMemoryAvailable`](isSharedMemoryAvailable.md) · [`isWasmAvailable`](isWasmAvailable.md)
<!-- END GENERATED -->

Clear the cached WASM feature-detection result.

## Details

- `detectWasmFeatures()` compiles its probe modules once and caches the record; this call drops the cache so the next detection re-runs.
- Has no return value, and is the testing companion of [`getCachedFeatures`](getCachedFeatures.md).

## Examples

### Basic Examples

```ts
clearFeatureCache();
getCachedFeatures() === null; // => true
```

## See Also

[`detectWasmFeatures`](detectWasmFeatures.md), [`getCachedFeatures`](getCachedFeatures.md).
