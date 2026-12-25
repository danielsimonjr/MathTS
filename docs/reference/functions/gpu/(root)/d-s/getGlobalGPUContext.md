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

Returns the process-wide GPU context.

## Details

- The context is created lazily on the first call, with the label `'MathTS-Global'`, and every later call returns the same instance until [`destroyGlobalGPU`](destroyGlobalGPU.md) drops it.
- A fresh context stands at `status 'uninitialized'`. The status changes only when the context initializes: `'ready'` on success, `'unavailable'` when the surface or the adapter is missing, `'error'` when an adapter or device request throws, and `'lost'` after device loss.
- The context owns the adapter, the device and the capabilities record; the awaitable entry points [`initializeGlobalGPU`](initializeGlobalGPU.md) and [`initializeGlobalGPUWithReason`](initializeGlobalGPUWithReason.md) drive it.
- `lastError` holds the error of an initialization failure, when the failure was an exception.

## Options

- None.

## Examples

### Basic Examples

```ts
getGlobalGPUContext() === getGlobalGPUContext(); // => true
getGlobalGPUContext().status; // => 'uninitialized'
```

## See Also

[`initializeGlobalGPU`](initializeGlobalGPU.md) initializes this context, and [`destroyGlobalGPU`](destroyGlobalGPU.md) drops it.
