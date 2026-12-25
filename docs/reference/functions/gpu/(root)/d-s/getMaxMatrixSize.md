# getMaxMatrixSize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/detect.ts)

**Surfaces:** package root

**Usage**

```ts
getMaxMatrixSize(capabilities: GPUCapabilities, bytesPerElement?: number): number
```

**See Also:** [`detectGPUCapabilities`](detectGPUCapabilities.md) · [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) · [`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) · [`getGPUAdapter`](getGPUAdapter.md) · [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md) · [`hasWebGPU`](hasWebGPU.md) · [`hasWebGPUSurface`](hasWebGPUSurface.md) · [`isBrowser`](isBrowser.md)
<!-- END GENERATED -->

Largest square matrix dimension the GPU can buffer for one element size.

## Details

- The limit is `floor(sqrt(min(maxBufferSize, maxStorageBufferBindingSize) / bytesPerElement))`: one square matrix must fit the smaller of the two buffer limits.
- `bytesPerElement` defaults to 4 (one `f32` per entry); pass 8 for an `f64` element plan.
- An unsupported (`supported: false`) capabilities record returns 0; a record without a boolean `supported` field throws `TypeError`, so a wrong object fails loudly instead of silently.

## Examples

The unsupported sentinel of `detectGPUCapabilities()` gives 0; a small synthetic record gives the dimension of the binding limit:

```ts
getMaxMatrixSize({
  supported: false,
  maxBufferSize: 0,
  maxStorageBufferBindingSize: 0,
  maxWorkgroupSize: [0, 0, 0],
  maxComputeInvocationsPerWorkgroup: 0,
  adapterInfo: null,
  isFallbackAdapter: false,
  features: [],
}); // => 0
getMaxMatrixSize({
  supported: true,
  maxBufferSize: 4096,
  maxStorageBufferBindingSize: 1024,
  maxWorkgroupSize: [32, 32, 2],
  maxComputeInvocationsPerWorkgroup: 512,
  adapterInfo: null,
  isFallbackAdapter: false,
  features: [],
}); // => 16
```

## See Also

[`detectGPUCapabilities`](detectGPUCapabilities.md), [`isGPUSuitableForMatrixOps`](isGPUSuitableForMatrixOps.md), [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md).
