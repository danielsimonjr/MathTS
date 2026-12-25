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

Request the WebGPU adapter of this environment, or `null` without one.

## Details

- Returns `Promise<GPUAdapter | null>`. A resolved `null` means no adapter (no WebGPU surface or the adapter request returned none); a rejection is a real failure (invalid options, security error) and callers must not treat the two alike.
- Records the outcome for `hasWebGPU()`: a resolved adapter marks WebGPU available, a resolved `null` marks it unavailable, both through the availability cache of [`resetWebGPUAvailabilityCache`](resetWebGPUAvailabilityCache.md).
- `options` forwards to the adapter request (`powerPreference`, `forceFallbackAdapter`).

## Examples

In a caller that awaits the promise (the doc-test does not await yet, so this page carries no `ts` example):

```ts
// const adapter = await getGPUAdapter();
// adapter === null; // a browser without an adapter, or any Node process
```

## See Also

[`detectGPUCapabilities`](detectGPUCapabilities.md), [`hasWebGPU`](hasWebGPU.md), [`getGpuDevice`](getGpuDevice.md).
