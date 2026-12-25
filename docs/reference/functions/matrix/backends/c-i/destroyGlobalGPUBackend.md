# destroyGlobalGPUBackend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/gpu/GPUBackend.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/gpu/GPUBackend.ts)

**Surfaces:** package root

**Usage**

```ts
destroyGlobalGPUBackend(): void
```

**See Also:** [`getGlobalGPUBackend`](getGlobalGPUBackend.md) · [`initializeGlobalGPUBackend`](initializeGlobalGPUBackend.md)
<!-- END GENERATED -->

Destroy the process-global GPU backend and drop its device.

## Details

- Releases the singleton that [`getGlobalGPUBackend`](getGlobalGPUBackend.md) hands out and marks it uninitialized; the next call to `getGlobalGPUBackend()` builds a fresh backend, so the identity below does not survive the call.
- Has no return value and is safe to call when no backend exists.

## Examples

### Basic Examples

```ts
destroyGlobalGPUBackend();
const gb = getGlobalGPUBackend();
gb.status; // => 'uninitialized'
getGlobalGPUBackend() === gb; // => true
destroyGlobalGPUBackend();
getGlobalGPUBackend() === gb; // => false
```

## See Also

[`getGlobalGPUBackend`](getGlobalGPUBackend.md), [`initializeGlobalGPUBackend`](initializeGlobalGPUBackend.md), [`destroyGlobalGPU`](<../../../gpu/(root)/d-s/destroyGlobalGPU.md>).
