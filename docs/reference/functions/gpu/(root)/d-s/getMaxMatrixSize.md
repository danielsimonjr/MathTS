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

Computes the largest square matrix dimension the GPU can hold.

## Details

- The answer is the largest `n` with `n² · bytesPerElement` not exceeding the smaller of `maxBufferSize` and `maxStorageBufferBindingSize`. The formula: `floor(sqrt(min(maxBufferSize, maxStorageBufferBindingSize) / bytesPerElement))`.
- The default `bytesPerElement` is 4, the f32 element size the GPU tier computes in (WGSL has no f64).
- A record with `supported: false` returns `0`, before the limit fields are read.
- A malformed record — one whose `supported` is not a boolean — throws `TypeError`, so a caller cannot silently size from garbage.

## Options

- None. The second argument `bytesPerElement` is one number, not an options object (default `4`).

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
getMaxMatrixSize(none); // => 0
const caps = {
  ...none,
  supported: true,
  maxBufferSize: 268435456,
  maxStorageBufferBindingSize: 134217728,
};
getMaxMatrixSize(caps); // => 5792
getMaxMatrixSize(caps, 8); // => 4096
```

## See Also

[`detectGPUCapabilities`](detectGPUCapabilities.md) produces the record, and [`isGPUSuitableForMatrixOps`](isGPUSuitableForMatrixOps.md) reduces a record to one boolean.
