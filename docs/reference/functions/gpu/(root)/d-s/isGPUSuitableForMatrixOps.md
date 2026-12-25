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

Reads a capabilities record into one boolean, synchronously.

## Details

- The gates are measured thresholds, not heuristics: `supported` must be `true`, `maxBufferSize` must reach `minBufferSize` (default 256 MiB), the workgroup elements `maxWorkgroupSize[0]·maxWorkgroupSize[1]·maxWorkgroupSize[2]` must reach 256, and `maxStorageBufferBindingSize` must reach 128 MiB.
- Every gate reads the record it is given. The function requests no adapter and touches no device, so the answer is a pure function of the record.
- Omitted capabilities default to the unsupported sentinel, so a zero-argument call returns `false`, not an exception. A record with `supported: false` also returns `false` before the other gates run.
- Pass the record from [`detectGPUCapabilities`](detectGPUCapabilities.md), or a fabricated record with the same shape in a test.

## Options

- None. The second argument `minBufferSize` is one number, not an options object (default `256 * 1024 * 1024`).

## Examples

### Basic Examples

```ts
const caps = {
  supported: true,
  adapterInfo: null,
  maxBufferSize: 268435456,
  maxWorkgroupSize: [16, 16, 1],
  maxStorageBufferBindingSize: 134217728,
  maxComputeInvocationsPerWorkgroup: 256,
  maxComputeWorkgroupsPerDimension: 65535,
  isFallbackAdapter: false,
  features: [],
};
isGPUSuitableForMatrixOps(caps); // => true
isGPUSuitableForMatrixOps({ ...caps, maxBufferSize: 1024 }); // => false
isGPUSuitableForMatrixOps({ ...caps, maxWorkgroupSize: [8, 4, 1] }); // => false
isGPUSuitableForMatrixOps({ ...caps, maxStorageBufferBindingSize: 1024 }); // => false
isGPUSuitableForMatrixOps(); // => false
```

## See Also

[`detectGPUCapabilities`](detectGPUCapabilities.md) produces the record, and [`getMaxMatrixSize`](getMaxMatrixSize.md) turns it into a matrix size.
