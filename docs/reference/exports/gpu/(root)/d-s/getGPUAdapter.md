# getGPUAdapter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/detect.ts)

**Surfaces:** package root

**Usage**

```ts
function getGPUAdapter(options?: GPURequestAdapterOptions): Promise<GPUAdapter | null>;
```

**See Also:** [`detectGPUCapabilities`](detectGPUCapabilities.md) · [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) · [`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) · [`getMaxMatrixSize`](getMaxMatrixSize.md) · [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md) · [`hasWebGPU`](hasWebGPU.md) · [`hasWebGPUSurface`](hasWebGPUSurface.md) · [`isBrowser`](isBrowser.md)
<!-- END GENERATED -->

Requests the WebGPU adapter directly.

## Details

- The call goes straight to `navigator.gpu.requestAdapter(options)`. With no surface, the promise resolves to `null` without a request.
- A resolved `null` is "no adapter": it is recorded so [`hasWebGPU`](hasWebGPU.md) reports `false`. A **rejected** promise is a real failure (invalid options, a security error) and propagates; the rejection is not recorded, so `hasWebGPU` keeps the surface-plus-cache answer.
- When the adapter resolves, one boolean records it as available for every later availability check.
- Every consumer passes through one adapter request per initialization; [`detectGPUCapabilities`](detectGPUCapabilities.md) and [`initializeGlobalGPU`](initializeGlobalGPU.md) call this function, so their options carry here.

## Options

- The optional object carries the `GPURequestAdapterOptions`:
  - `powerPreference`: `'high-performance'` or `'low-power'`; unset lets the runtime choose.
  - `forceFallbackAdapter`: request the software fallback adapter explicitly.

## Examples

### Basic Examples

```ts
const adapter = await getGPUAdapter();
adapter === null || typeof adapter.requestDevice === 'function'; // => true
```

## See Also

[`detectGPUCapabilities`](detectGPUCapabilities.md) builds the capabilities record from the adapter, and [`initializeGlobalGPU`](initializeGlobalGPU.md) initializes the global context through one adapter request.
