# initializeGlobalGPU

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/GPUContext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/GPUContext.ts)

**Surfaces:** package root

**Usage**

```ts
function initializeGlobalGPU(options?: GPUContextOptions): Promise<boolean>;
```

**See Also:** [`destroyGlobalGPU`](destroyGlobalGPU.md) · [`getGlobalGPUContext`](getGlobalGPUContext.md) · [`initializeGlobalGPUWithReason`](initializeGlobalGPUWithReason.md)
<!-- END GENERATED -->

Initialize the process-global WebGPU context and tell whether it got a device.

## Details

- Returns `Promise<boolean>`: `true` when the global context reached the `device-ready` state, `false` when no adapter is available or initialization failed — the boolean hides which of the two happened.
- Repeated calls reuse the context's own initialization state and are safe to call again: an initialized context answers immediately.
- The reason is available from [`initializeGlobalGPUWithReason`](initializeGlobalGPUWithReason.md), which distinguishes `"unavailable"` from `"error"`.

## Examples

In a caller that awaits the promise (the doc-test does not await yet, so this page carries no `ts` example):

```ts
// const ready = await initializeGlobalGPU();
// ready === false; // a Node process: the tier stays CPU-only
```

## See Also

[`initializeGlobalGPUWithReason`](initializeGlobalGPUWithReason.md), [`destroyGlobalGPU`](destroyGlobalGPU.md), [`getGpuDevice`](getGpuDevice.md).
