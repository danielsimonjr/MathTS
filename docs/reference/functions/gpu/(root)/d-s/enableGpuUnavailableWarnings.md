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

Opt in to a one-time console warning when the WebGPU adapter is missing.

## Details

- Node stays quiet by default; this call opts in, and the warning fires at most once per enable cycle — the `warnedUnavailable` latch stops a probe loop from spamming.
- The warning names the CPU fallback directly, so a caller that stays on the CPU path by design is not warned again.
- Pair it with [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) to turn the warnings back off and reset the latch.

## Examples

`enableGpuUnavailableWarnings()` has no return value:

```ts
if (hasWebGPU() === false) {
  enableGpuUnavailableWarnings();
}
```

## See Also

[`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md), [`hasWebGPU`](hasWebGPU.md), [`getGPUAdapter`](getGPUAdapter.md).
