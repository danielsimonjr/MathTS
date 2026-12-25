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

Tell whether the WebGPU API is present and the adapter probe has not ruled it out.

## Details

- Two gates: the API surface (`navigator.gpu`, the check of [`hasWebGPUSurface`](hasWebGPUSurface.md)) and the cached adapter availability. A resolved `null` from an adapter request records unavailability, so a failed probe makes later `hasWebGPU()` calls return `false` without re-probing.
- `false` in every Node process: WebGPU is a browser API and Node carries no `navigator.gpu`.
- The availability record resets on [`resetWebGPUAvailabilityCache`](resetWebGPUAvailabilityCache.md), [`resetGpuDevice`](resetGpuDevice.md) and [`destroyGlobalGPU`](destroyGlobalGPU.md), which re-arm the next probe.

## Examples

This host has no WebGPU surface, so both checks are `false`:

```ts
hasWebGPUSurface(); // => false
hasWebGPU(); // => false
```

## See Also

[`hasWebGPUSurface`](hasWebGPUSurface.md), [`detectGPUCapabilities`](detectGPUCapabilities.md), [`resetWebGPUAvailabilityCache`](resetWebGPUAvailabilityCache.md).
