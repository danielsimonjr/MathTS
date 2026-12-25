# getGlobalGPUContext

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/GPUContext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/GPUContext.ts)

**Surfaces:** package root

**Usage**

```ts
getGlobalGPUContext(): GPUContext
```

**See Also:** [`destroyGlobalGPU`](destroyGlobalGPU.md) · [`initializeGlobalGPU`](initializeGlobalGPU.md) · [`initializeGlobalGPUWithReason`](initializeGlobalGPUWithReason.md)
<!-- END GENERATED -->

Return the process-global WebGPU context, creating it on first call.

## Details

- The singleton is stored process-wide, so every GPU consumer of the process shares one device and one set of buffers.
- The context is created lazily with the `MathTS-Global` label and starts `uninitialized`; [`initializeGlobalGPU`](initializeGlobalGPU.md) drives it to an initialized device.
- `destroyGlobalGPU()` clears the handle, so the next call builds a fresh context.

## Examples

The context is always an object; its `status` decides whether a device exists:

```ts
destroyGlobalGPU();
getGlobalGPUContext() !== null; // => true
```

## See Also

[`initializeGlobalGPU`](initializeGlobalGPU.md), [`destroyGlobalGPU`](destroyGlobalGPU.md), [`getGPUAdapter`](getGPUAdapter.md).
