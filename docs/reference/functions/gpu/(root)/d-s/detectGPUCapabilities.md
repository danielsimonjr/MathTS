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

Detect the capabilities of the WebGPU adapter of this environment.

## Details

- Returns `Promise<GPUCapabilities>`; the record carries `supported`, `adapterInfo`, the adapter limits (`maxBufferSize`, `maxWorkgroupSize`, `maxStorageBufferBindingSize`, `maxComputeInvocationsPerWorkgroup`, `maxComputeWorkgroupsPerDimension`), `isFallbackAdapter` and the supported feature list.
- Without a WebGPU surface (`navigator.gpu`) the promise resolves to the unsupported sentinel: `supported: false` with zero limits and `adapterInfo: null` — it never rejects for a missing adapter.
- `preferHighPerformance` (default `true`) selects the `powerPreference` of the adapter request: `"high-performance"` by default, `"low-power"` when `false`.

## Examples

In a caller that awaits the promise (the doc-test does not await yet, so this page carries no `ts` example):

```ts
// const caps = await detectGPUCapabilities();
// Number.isInteger(caps.maxBufferSize); // true, or `supported: false` without WebGPU
```

## See Also

[`isGPUSuitableForMatrixOps`](isGPUSuitableForMatrixOps.md), [`getMaxMatrixSize`](getMaxMatrixSize.md), [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md), [`getGPUAdapter`](getGPUAdapter.md).
