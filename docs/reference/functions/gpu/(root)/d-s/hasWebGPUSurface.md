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

Tell whether the WebGPU API surface (`navigator.gpu`) is present.

## Details

- Pure presence check of the browser API: `"gpu" in navigator`, and always `false` in an environment without `navigator` (any Node process).
- It does not probe an adapter and does not read the availability cache: a present surface with no adapter still reports `true`.
- Pair it with [`hasWebGPU`](hasWebGPU.md), which also reads the adapter-availability record.

## Examples

This host has no `navigator`:

```ts
hasWebGPUSurface(); // => false
isBrowser(); // => false
```

## See Also

[`hasWebGPU`](hasWebGPU.md), [`getGPUAdapter`](getGPUAdapter.md), [`isBrowser`](isBrowser.md).
