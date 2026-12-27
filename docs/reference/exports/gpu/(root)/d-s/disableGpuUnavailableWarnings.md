# disableGpuUnavailableWarnings

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/detect.ts)

**Surfaces:** package root

**Usage**

```ts
disableGpuUnavailableWarnings(): void
```

**See Also:** [`detectGPUCapabilities`](detectGPUCapabilities.md) · [`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) · [`getGPUAdapter`](getGPUAdapter.md) · [`getMaxMatrixSize`](getMaxMatrixSize.md) · [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md) · [`hasWebGPU`](hasWebGPU.md) · [`hasWebGPUSurface`](hasWebGPUSurface.md) · [`isBrowser`](isBrowser.md)
<!-- END GENERATED -->

Turns the missing-adapter console warning back off.

## Details

- The call clears the warn flag **and** the one-shot guard, so a later [`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) call logs again from a clean state.
- The flag is process-global mutable state; a bundle of callers that touch it must agree on the final value, each call last-write-wins.
- The call is silent even when a warning was never armed: it changes flags, not state of the device.

## Examples

### Basic Examples

```ts
enableGpuUnavailableWarnings();
const before = isGpuEnabled();
disableGpuUnavailableWarnings();
isGpuEnabled() === before; // => true
```

## See Also

[`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) turns the warning on, and [`initializeGlobalGPUWithReason`](initializeGlobalGPUWithReason.md) resolves the failure as a reason the warning would have printed.
