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

Turn the missing-WebGPU warnings of the adapter probes back off.

## Details

- Clears the opt-in `warnOnUnavailable` flag and the one-shot `warnedUnavailable` latch, so a later [`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) call can warn again.
- Warnings stay off by default: in Node the adapter probes record the missing adapter silently and status stays the record.
- The switch is process-global.

## Examples

`disableGpuUnavailableWarnings()` has no return value:

```ts
enableGpuUnavailableWarnings();
disableGpuUnavailableWarnings();
```

## See Also

[`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md), [`hasWebGPU`](hasWebGPU.md), [`getGPUAdapter`](getGPUAdapter.md).
