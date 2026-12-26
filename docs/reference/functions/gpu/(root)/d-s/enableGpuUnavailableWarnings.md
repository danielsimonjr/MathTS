# enableGpuUnavailableWarnings

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/detect.ts)

**Surfaces:** package root

**Usage**

```ts
enableGpuUnavailableWarnings(): void
```

**See Also:** [`detectGPUCapabilities`](detectGPUCapabilities.md) · [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) · [`getGPUAdapter`](getGPUAdapter.md) · [`getMaxMatrixSize`](getMaxMatrixSize.md) · [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md) · [`hasWebGPU`](hasWebGPU.md) · [`hasWebGPUSurface`](hasWebGPUSurface.md) · [`isBrowser`](isBrowser.md)
<!-- END GENERATED -->

Turns on the console warning for the missing-adapter path.

## Details

- The warning is off by default. Enable it before requesting a device to log a missing WebGPU surface or an unavailable adapter.
- A failed initialization logs at most one warning until [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) clears the guard. Probing for a surface alone leaves the guard unchanged.
- The setting applies to the whole process. Changing it leaves the GPU dispatch preference intact.

## Examples

### Basic Examples

```ts
const before = isGpuEnabled();
enableGpuUnavailableWarnings();
isGpuEnabled() === before; // => true
disableGpuUnavailableWarnings();
```

## See Also

[`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) turns the warning off again, and [`initializeGlobalGPUWithReason`](initializeGlobalGPUWithReason.md) resolves the same failure as a reason instead of a warning.
