# getRecommendedWorkgroupSize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/detect.ts)

**Surfaces:** package root

**Usage**

```ts
getRecommendedWorkgroupSize(capabilities: GPUCapabilities): [number, number, number]
```

**See Also:** [`detectGPUCapabilities`](detectGPUCapabilities.md) · [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) · [`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) · [`getGPUAdapter`](getGPUAdapter.md) · [`getMaxMatrixSize`](getMaxMatrixSize.md) · [`hasWebGPU`](hasWebGPU.md) · [`hasWebGPUSurface`](hasWebGPUSurface.md) · [`isBrowser`](isBrowser.md)
<!-- END GENERATED -->

Suggested WebGPU workgroup dimensions for the matrix compute shaders.

## Details

- Returns `[1, 1, 1]` for an unsupported (`supported: false`) capabilities record, and otherwise clamps the preferred 16 × 16 tile to the adapter's `maxWorkgroupSize[0..1]` with `z = 1`.
- When `x * y` would exceed `maxComputeInvocationsPerWorkgroup`, the larger dimension halves until the product fits.
- The tile balances occupancy against memory-access patterns for the row-major matrix kernels of the package.

## Examples

The unsupported sentinel gives the single-thread fallback; a small synthetic record gives the plain 16 × 16 tile:

```ts
getRecommendedWorkgroupSize({
  supported: false,
  maxBufferSize: 0,
  maxStorageBufferBindingSize: 0,
  maxWorkgroupSize: [0, 0, 0],
  maxComputeInvocationsPerWorkgroup: 0,
  adapterInfo: null,
  isFallbackAdapter: false,
  features: [],
}); // => [1, 1, 1]
getRecommendedWorkgroupSize({
  supported: true,
  maxBufferSize: 4096,
  maxStorageBufferBindingSize: 1024,
  maxWorkgroupSize: [32, 32, 2],
  maxComputeInvocationsPerWorkgroup: 512,
  adapterInfo: null,
  isFallbackAdapter: false,
  features: [],
}); // => [16, 16, 1]
```

## See Also

[`detectGPUCapabilities`](detectGPUCapabilities.md), [`getMaxMatrixSize`](getMaxMatrixSize.md), [`isGPUSuitableForMatrixOps`](isGPUSuitableForMatrixOps.md).
