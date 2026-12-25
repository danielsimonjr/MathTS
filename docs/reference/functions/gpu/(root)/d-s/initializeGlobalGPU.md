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

Initializes the global GPU context.

## Details

- The promise resolves to `true` when the context reaches `status 'ready'`, and to `false` otherwise. It never rejects: no surface, a missing adapter, a failing adapter or device request is a resolved `false`, never an exception.
- Concurrent callers share one in-flight initialization, so N calls run one adapter request, not N.
- When the context is already `'ready'`, the promise resolves to `true` without a new adapter request.
- A resolved `false` leaves the reason on the context: its `status` reads `'unavailable'` for a missing surface or adapter and `'error'` for a thrown request; `lastError` holds the thrown error. [`initializeGlobalGPUWithReason`](initializeGlobalGPUWithReason.md) resolves that reason directly.
- The function is asynchronous, so this page keeps its example values in prose: in Node, `await initializeGlobalGPU()` resolves to `false`, and `getGlobalGPUContext().status` stands at `'unavailable'`.

## Options

- The optional object carries the `GPUContext` options:
  - `preferHighPerformance` (default `true`): `false` passes `'low-power'` to the adapter request.
  - `requiredFeatures`: the device features the context requires.
  - `requiredLimits`: the device limits the context requires.
  - `label`: a debug label, `'MathTS-Global'` by default.

## Examples

### Basic Examples

```ts
// const ok = await initializeGlobalGPU();
// getGlobalGPUContext().status after a resolved false: 'unavailable' in Node, 'ready' with a device
```

## See Also

[`initializeGlobalGPUWithReason`](initializeGlobalGPUWithReason.md) resolves the failure reason, and [`getGlobalGPUContext`](getGlobalGPUContext.md) holds the context this call drives.
