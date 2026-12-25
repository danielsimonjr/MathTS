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

- The warning is off by default, so a Node runner sees no output for an environment without WebGPU; this call opts the process into it.
- The warning fires at most once per process: the flag holds a one-shot guard, so a burst of failed initializations logs one message, not one per call. [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) also re-arms the guard for a later enable.
- The warn fires from the code path that records a missing adapter — `GPUContext.initialize` with no surface or with a resolved-`null` adapter request — not from a probe.
- The message names the CPU-path fallback and the context status it left: "WebGPU adapter unavailable; staying on the CPU path (GPUContext.status \"unavailable\")."

## Options

- None.

## Examples

### Basic Examples

```ts
enableGpuUnavailableWarnings();
disableGpuUnavailableWarnings();
```

## See Also

[`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) turns the warning off again, and [`initializeGlobalGPUWithReason`](initializeGlobalGPUWithReason.md) resolves the same failure as a reason instead of a warning.
