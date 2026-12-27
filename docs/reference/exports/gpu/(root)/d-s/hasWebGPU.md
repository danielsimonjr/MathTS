# hasWebGPU

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/detect.ts)

**Surfaces:** package root

**Usage**

```ts
hasWebGPU(): boolean
```

**See Also:** [`detectGPUCapabilities`](detectGPUCapabilities.md) · [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) · [`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) · [`getGPUAdapter`](getGPUAdapter.md) · [`getMaxMatrixSize`](getMaxMatrixSize.md) · [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md) · [`hasWebGPUSurface`](hasWebGPUSurface.md) · [`isBrowser`](isBrowser.md)
<!-- END GENERATED -->

Reports WebGPU availability as the process has measured it so far.

## Details

- Returns `false` when the `navigator.gpu` surface is absent, and `false` when a `requestAdapter()` call has resolved `null` and so recorded a missing adapter.
- A **rejected** `requestAdapter()` is a real failure, not a missing adapter: the rejection is not recorded, so `hasWebGPU()` still returns what the surface and earlier results say.
- The recorded availability is one process-level cached boolean. [`resetWebGPUAvailabilityCache`](resetWebGPUAvailabilityCache.md) clears it, and [`destroyGlobalGPU`](destroyGlobalGPU.md) clears it with everything else.
- When running in Node, the result depends on whether the environment provides `navigator.gpu`.

## Examples

### Basic Examples

```ts
resetWebGPUAvailabilityCache();
hasWebGPU() === hasWebGPUSurface(); // => true
```

## See Also

[`hasWebGPUSurface`](hasWebGPUSurface.md) answers the surface question alone, [`getGPUAdapter`](getGPUAdapter.md) records the measured state, and [`resetWebGPUAvailabilityCache`](resetWebGPUAvailabilityCache.md) clears it.
