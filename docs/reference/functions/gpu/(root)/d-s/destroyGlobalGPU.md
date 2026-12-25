# destroyGlobalGPU

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/GPUContext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/GPUContext.ts)

**Surfaces:** package root

**Usage**

```ts
destroyGlobalGPU(): void
```

**See Also:** [`getGlobalGPUContext`](getGlobalGPUContext.md) · [`initializeGlobalGPU`](initializeGlobalGPU.md) · [`initializeGlobalGPUWithReason`](initializeGlobalGPUWithReason.md)
<!-- END GENERATED -->

Destroy the global WebGPU context and release its device.

## Details

- Destroys the shared [`GPUContext`](getGlobalGPUContext.md) created by `getGlobalGPUContext()` / `initializeGlobalGPU()` and sets the global handle to `null`.
- Resets the cached WebGPU availability flag (the work of [`resetWebGPUAvailabilityCache`](resetWebGPUAvailabilityCache.md)), so the next probe re-checks the adapter from scratch.
- Synchronous and always safe to call: with no context created it does nothing.

## Examples

`destroyGlobalGPU()` has no return value; the next [`getGlobalGPUContext()`](getGlobalGPUContext.md) call creates a fresh context.

```ts
destroyGlobalGPU();
getGlobalGPUContext() !== null; // => true
```

## See Also

[`initializeGlobalGPU`](initializeGlobalGPU.md), [`resetGpuDevice`](resetGpuDevice.md), [`getGlobalGPUBackend`](../../../matrix/backends/c-i/getGlobalGPUBackend.md).
