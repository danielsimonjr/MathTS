# isBrowser

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/detect.ts)

**Surfaces:** package root

**Usage**

```ts
isBrowser(): boolean
```

**See Also:** [`detectGPUCapabilities`](detectGPUCapabilities.md) · [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) · [`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) · [`getGPUAdapter`](getGPUAdapter.md) · [`getMaxMatrixSize`](getMaxMatrixSize.md) · [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md) · [`hasWebGPU`](hasWebGPU.md) · [`hasWebGPUSurface`](hasWebGPUSurface.md)
<!-- END GENERATED -->

Tell whether the process runs in a browser environment.

## Details

- `true` only when both globals exist: `window` and `navigator`. A Node process, a worker without `window`, or a headless runtime returns `false`.
- It is a cheap synchronous check of the global scope and does not probe WebGPU.

## Examples

This host is Node, so the browser pair is absent:

```ts
isBrowser(); // => false
```

## See Also

[`hasWebGPUSurface`](hasWebGPUSurface.md), [`hasWebGPU`](hasWebGPU.md).
