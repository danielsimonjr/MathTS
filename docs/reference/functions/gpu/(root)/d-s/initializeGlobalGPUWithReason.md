# initializeGlobalGPUWithReason

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/GPUContext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/GPUContext.ts)

**Surfaces:** package root

**Usage**

```ts
function initializeGlobalGPUWithReason(options?: GPUContextOptions): Promise<GlobalGPUInitResult>;
```

**See Also:** [`destroyGlobalGPU`](destroyGlobalGPU.md) · [`getGlobalGPUContext`](getGlobalGPUContext.md) · [`initializeGlobalGPU`](initializeGlobalGPU.md)
<!-- END GENERATED -->

Initializes the global GPU context and resolves a stable failure reason.

## Details

- The promise resolves to `{ ok: true }` on success, and to `{ ok: false, reason: 'unavailable' | 'error' }` otherwise. It never rejects.
- `reason: 'unavailable'` covers the ordinary environment answer: no `navigator.gpu` surface, or the adapter request resolved `null`. The context status then stands at `'unavailable'`.
- `reason: 'error'` covers a rejected adapter or device request, or any other exception in initialization. The context status stands at `'error'`, and `lastError` holds the thrown error.
- The two reasons are stable string values, so a caller can branch on the result and report a user-facing cause without reading the context.

## Options

- The optional object carries the GPU context options:
  - `preferHighPerformance` (default `true`): `false` passes `'low-power'` to the adapter request.
  - `requiredFeatures`: the device features the context requires.
  - `requiredLimits`: the device limits the context requires.
  - `label`: a debug label, `'MathTS-Global'` by default.

## Examples

### Basic Examples

```ts
// const result = await initializeGlobalGPUWithReason();
// result is { ok: false, reason: 'unavailable' } in Node, where no navigator.gpu surface exists
```

## See Also

[`initializeGlobalGPU`](initializeGlobalGPU.md) resolves the boolean form, and [`getGlobalGPUContext`](getGlobalGPUContext.md) holds the context this call drives.
