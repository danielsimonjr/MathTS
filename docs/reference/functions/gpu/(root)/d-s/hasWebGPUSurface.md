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

- The whole check is `'gpu' in navigator`. Anything that exposes `navigator.gpu` counts, so the page answers the surface question only.
- Node exposes no `navigator`, so the built packages get `false` in Node.
- Surface alone does not prove a working device. [`hasWebGPU`](hasWebGPU.md) folds the adapter availability that adapter requests have recorded into the answer.

## Options

- None.

## Examples

### Basic Examples

```ts
hasWebGPUSurface(); // => false
```

## See Also

[`hasWebGPU`](hasWebGPU.md) adds the recorded adapter state, and [`resetWebGPUAvailabilityCache`](resetWebGPUAvailabilityCache.md) clears it.
