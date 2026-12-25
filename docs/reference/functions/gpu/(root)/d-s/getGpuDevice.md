# getGpuDevice

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/device.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/device.ts)

**Surfaces:** package root

**Usage**

```ts
function getGpuDevice(options?: GPUContextOptions): Promise<GPUDevice | null>;
```

**See Also:** [`resetGpuDevice`](resetGpuDevice.md)
<!-- END GENERATED -->

Get the shared WebGPU device, or `null` when the GPU tier is unavailable.

## Details

- Returns `Promise<GPUDevice | null>`. Concurrent first callers coalesce onto one in-flight initialization promise and share its result.
- Never rejects: an unavailable device (no adapter, unsupported environment, init failure) resolves to `null` and the caller falls back to the CPU path.
- A device-lost event clears the cache (the work of [`resetGpuDevice`](resetGpuDevice.md)), so the next call re-acquires a fresh device instead of handing out the corpse.

## Examples

In a caller that awaits the promise (the doc-test does not await yet, so this page carries no `ts` example):

```ts
// const device = await getGpuDevice();
// device === null; // a Node process, or a browser without an adapter
```

## See Also

[`initializeGlobalGPU`](initializeGlobalGPU.md), [`resetGpuDevice`](resetGpuDevice.md), [`getGlobalGPUContext`](getGlobalGPUContext.md).
