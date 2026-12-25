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

Clear the cached WebGPU adapter-availability record.

## Details

- The availability cache turns a failed adapter request (`hasWebGPU() === false`) into a record that later probes read instead of re-requesting; this call clears it so the next probe asks the platform again.
- Called by `destroyGlobalGPU()` / `resetGpuDevice()` automatically; a caller pairs it with its own adapter re-probe.
- Pure cache control: it neither requests an adapter nor touches a device.

## Examples

`resetWebGPUAvailabilityCache()` has no return value:

```ts
resetWebGPUAvailabilityCache();
```

## See Also

[`hasWebGPU`](hasWebGPU.md), [`getGPUAdapter`](getGPUAdapter.md), [`resetGpuDevice`](resetGpuDevice.md).
