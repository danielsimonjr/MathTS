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

Chooses the compute workgroup shape for one capabilities record.

## Details

- The target is the 16 × 16 (256-thread) workgroup, a common choice that balances occupancy and memory access patterns; the third axis is always 1.
- With `supported: false` the answer is `[1, 1, 1]`, no matter what the limit fields hold.
- With a supported record, each axis is clamped to its limit field, and when `x·y` exceeds `maxComputeInvocationsPerWorkgroup` the larger axis is halved until the product fits.
- The limit fields come from a [`detectGPUCapabilities`](detectGPUCapabilities.md) resolution (or a fabricated record of the same shape); the function is synchronous and requests nothing.

## Options

- None.

## Examples

### Basic Examples

```ts
const none = {
  supported: false,
  adapterInfo: null,
  maxBufferSize: 0,
  maxWorkgroupSize: [0, 0, 0],
  maxStorageBufferBindingSize: 0,
  maxComputeInvocationsPerWorkgroup: 0,
  maxComputeWorkgroupsPerDimension: 0,
  isFallbackAdapter: false,
  features: [],
};
getRecommendedWorkgroupSize(none); // => [1, 1, 1]
const caps = {
  ...none,
  supported: true,
  maxWorkgroupSize: [16, 16, 1],
  maxComputeInvocationsPerWorkgroup: 64,
};
getRecommendedWorkgroupSize(caps); // => [8, 8, 1]
```

## See Also

[`detectGPUCapabilities`](detectGPUCapabilities.md) produces the record, and [`isGPUSuitableForMatrixOps`](isGPUSuitableForMatrixOps.md) reduces a record to one boolean.
