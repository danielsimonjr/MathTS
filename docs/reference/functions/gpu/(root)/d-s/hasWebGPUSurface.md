# hasWebGPUSurface

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/detect.ts)

**Surfaces:** package root

**Usage**

```ts
hasWebGPUSurface(): boolean
```

**See Also:** [`detectGPUCapabilities`](detectGPUCapabilities.md) · [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) · [`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) · [`getGPUAdapter`](getGPUAdapter.md) · [`getMaxMatrixSize`](getMaxMatrixSize.md) · [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md) · [`hasWebGPU`](hasWebGPU.md) · [`isBrowser`](isBrowser.md)
<!-- END GENERATED -->

Reports whether the WebGPU API surface is present, without proving an adapter.

## Details

- When `navigator` exists, the function checks whether it has a `gpu` property. It returns `false` if `navigator` is absent.
- A runtime can expose `navigator` without providing WebGPU. This is common in Node.
- Surface alone does not prove a working device. [`hasWebGPU`](hasWebGPU.md) folds the adapter availability that adapter requests have recorded into the answer.

## Examples

### Basic Examples

```ts
const present = typeof navigator !== 'undefined' && 'gpu' in navigator;
hasWebGPUSurface() === present; // => true
```

## See Also

[`hasWebGPU`](hasWebGPU.md) adds the recorded adapter state, and [`resetWebGPUAvailabilityCache`](resetWebGPUAvailabilityCache.md) clears it.
