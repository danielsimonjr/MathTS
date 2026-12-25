# resetWebGPUAvailabilityCache

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/detect.ts)

**Surfaces:** package root

**Usage**

```ts
resetWebGPUAvailabilityCache(): void
```

**See Also:** [`detectGPUCapabilities`](detectGPUCapabilities.md) · [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) · [`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) · [`getGPUAdapter`](getGPUAdapter.md) · [`getMaxMatrixSize`](getMaxMatrixSize.md) · [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md) · [`hasWebGPU`](hasWebGPU.md) · [`hasWebGPUSurface`](hasWebGPUSurface.md)
<!-- END GENERATED -->

Clears the recorded adapter availability so the next availability check re-derives it.

## Details

- The cache holds one process-level boolean that adapter requests write. After this call, [`hasWebGPU`](hasWebGPU.md) answers from the surface alone again until a later adapter request records a new result.
- [`destroyGlobalGPU`](destroyGlobalGPU.md) and [`resetGpuDevice`](resetGpuDevice.md) clear the cache themselves, so a reset of the GPU world never leaves a stale availability answer behind.
- The call is safe at any time; when nothing was recorded, it changes nothing.

## Options

- None.

## Examples

### Basic Examples

```ts
resetWebGPUAvailabilityCache();
hasWebGPU(); // => false
```

## See Also

[`hasWebGPU`](hasWebGPU.md) reads the cache this call clears, and [`resetGpuDevice`](resetGpuDevice.md) clears it with the device state.
