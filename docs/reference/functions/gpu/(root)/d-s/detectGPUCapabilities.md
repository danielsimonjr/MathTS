# detectGPUCapabilities

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/detect.ts)

**Surfaces:** package root

**Usage**

```ts
function detectGPUCapabilities(preferHighPerformance?: boolean): Promise<GPUCapabilities>;
```

**See Also:** [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) · [`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) · [`getGPUAdapter`](getGPUAdapter.md) · [`getMaxMatrixSize`](getMaxMatrixSize.md) · [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md) · [`hasWebGPU`](hasWebGPU.md) · [`hasWebGPUSurface`](hasWebGPUSurface.md) · [`isBrowser`](isBrowser.md)
<!-- END GENERATED -->

Reads the adapter limits and adapter info into the public capabilities object.

## Details

- Resolves to the **unsupported sentinel** when the `navigator.gpu` surface is absent or `requestAdapter()` resolves `null`: `supported` is `false`, `adapterInfo` is `null`, and every limit field is `0`. The sentinel is the object that a zero-argument [`isGPUSuitableForMatrixOps`](isGPUSuitableForMatrixOps.md) call assumes.
- With a live adapter, each limit field reads one adapter limit, `features` is the feature set as strings, and `isFallbackAdapter` is the adapter's own flag. The unsupported sentinel has `isFallbackAdapter: false` and an empty `features` list.
- `preferHighPerformance` passes `powerPreference: 'high-performance'` to the adapter request (the default); `false` passes `'low-power'`. The request goes through [`getGPUAdapter`](getGPUAdapter.md), so its outcome is recorded on the availability cache that [`hasWebGPU`](hasWebGPU.md) reads.
- The promise resolves; it never rejects. On Node the resolved value is the sentinel, with the adapter-dependent fields left at zero.
- The function is asynchronous, so this page keeps its example values in prose: in Node, `await detectGPUCapabilities()` resolves to the unsupported sentinel (`supported: false`, zeros, empty features).

## Options

- None. The one argument is the boolean `preferHighPerformance` (default `true`).

## Examples

### Basic Examples

```ts
// const caps = await detectGPUCapabilities();
// pass `caps` to isGPUSuitableForMatrixOps, getMaxMatrixSize or getRecommendedWorkgroupSize
```

## See Also

[`getGPUAdapter`](getGPUAdapter.md) requests the adapter under the same availability recording, [`isGPUSuitableForMatrixOps`](isGPUSuitableForMatrixOps.md) turns the resolved record into one boolean, and [`getMaxMatrixSize`](getMaxMatrixSize.md) turns it into a matrix size.
