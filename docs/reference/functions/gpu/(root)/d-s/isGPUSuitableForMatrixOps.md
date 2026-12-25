# isGPUSuitableForMatrixOps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/detect.ts)

**Surfaces:** package root

**Usage**

```ts
isGPUSuitableForMatrixOps(capabilities?: GPUCapabilities, minBufferSize?: number): boolean
```

**See Also:** [`detectGPUCapabilities`](detectGPUCapabilities.md) · [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) · [`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) · [`getGPUAdapter`](getGPUAdapter.md) · [`getMaxMatrixSize`](getMaxMatrixSize.md) · [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md) · [`hasWebGPU`](hasWebGPU.md) · [`hasWebGPUSurface`](hasWebGPUSurface.md)
<!-- END GENERATED -->

Synchronous suitability check of a capabilities record for the matrix kernels.

## Details

- Omitted capabilities fall back to the unsupported sentinel, so `isGPUSuitableForMatrixOps()` returns `false` — it never probes the GPU and never throws for a missing adapter record.
- Three thresholds against the record of [`detectGPUCapabilities`](detectGPUCapabilities.md): `maxBufferSize` at least `minBufferSize` (default 256 MiB), `maxWorkgroupSize` product at least 256 invocations, and `maxStorageBufferBindingSize` at least 128 MiB.
- Failing any of the three returns `false`; pass `minBufferSize` to test a smaller device against a lower bar.

## Examples

The zero-argument form is `false`; the thresholds decide a synthetic record:

```ts
isGPUSuitableForMatrixOps(); // => false
isGPUSuitableForMatrixOps({
  supported: true,
  maxBufferSize: 32 * 1024 * 1024,
  maxStorageBufferBindingSize: 64 * 1024 * 1024,
  maxWorkgroupSize: [32, 32, 2],
  maxComputeInvocationsPerWorkgroup: 512,
  adapterInfo: null,
  isFallbackAdapter: false,
  features: [],
}); // => false
isGPUSuitableForMatrixOps({
  supported: true,
  maxBufferSize: 512 * 1024 * 1024,
  maxStorageBufferBindingSize: 256 * 1024 * 1024,
  maxWorkgroupSize: [32, 32, 2],
  maxComputeInvocationsPerWorkgroup: 512,
  adapterInfo: null,
  isFallbackAdapter: false,
  features: [],
}); // => true
```

## See Also

[`detectGPUCapabilities`](detectGPUCapabilities.md), [`getMaxMatrixSize`](getMaxMatrixSize.md), [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md).
