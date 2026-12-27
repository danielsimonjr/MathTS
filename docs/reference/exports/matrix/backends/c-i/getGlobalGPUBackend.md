# getGlobalGPUBackend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/gpu/GPUBackend.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/gpu/GPUBackend.ts)

**Surfaces:** package root

**Usage**

```ts
getGlobalGPUBackend(): GPUBackend
```

**See Also:** [`destroyGlobalGPUBackend`](destroyGlobalGPUBackend.md) · [`initializeGlobalGPUBackend`](initializeGlobalGPUBackend.md)
<!-- END GENERATED -->

Return the process-global GPU backend, creating it on first call.

## Details

- The singleton is created lazily and shared by every consumer of the package; repeated calls return the same object.
- The backend starts `"uninitialized"`; [`initializeGlobalGPUBackend`](initializeGlobalGPUBackend.md) drives it to a ready device, and no compute shader runs before that.
- A distinct per-caller backend comes from [`createGPUMatrixBackend`](createGPUMatrixBackend.md), which never touches this singleton.

## Examples

### Basic Examples

```ts
destroyGlobalGPUBackend();
const gb = getGlobalGPUBackend();
getGlobalGPUBackend() === gb; // => true
gb.status; // => 'uninitialized'
```

## See Also

[`initializeGlobalGPUBackend`](initializeGlobalGPUBackend.md), [`destroyGlobalGPUBackend`](destroyGlobalGPUBackend.md), [`createGPUMatrixBackend`](createGPUMatrixBackend.md).
