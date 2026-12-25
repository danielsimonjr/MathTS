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

Initialize the global WebGPU context and report why initialization failed.

## Details

- Returns `Promise<GlobalGPUInitResult>`: `{ ok: true }`, or `{ ok: false, reason: 'unavailable' }` when no adapter is present and `{ ok: false, reason: 'error' }` when initialization threw.
- The reason comes from the context's `status` after a failed initialize, so `'unavailable'` and `'error'` are the only two failure kinds.
- An already-initialized context answers with `{ ok: true }` without re-initializing.

## Examples

In a caller that awaits the promise (the doc-test does not await yet, so this page carries no `ts` example):

```ts
// const result = await initializeGlobalGPUWithReason();
// result; // { ok: false, reason: 'unavailable' } in a Node process
```

## See Also

[`initializeGlobalGPU`](initializeGlobalGPU.md), [`destroyGlobalGPU`](destroyGlobalGPU.md), [`getGpuDevice`](getGpuDevice.md).
