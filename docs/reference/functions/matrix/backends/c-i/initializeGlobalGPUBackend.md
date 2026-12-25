# initializeGlobalGPUBackend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/gpu/GPUBackend.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/gpu/GPUBackend.ts)

**Surfaces:** package root

**Usage**

```ts
function initializeGlobalGPUBackend(options?: GPUBackendOptions): Promise<boolean>;
```

**See Also:** [`destroyGlobalGPUBackend`](destroyGlobalGPUBackend.md) · [`getGlobalGPUBackend`](getGlobalGPUBackend.md)
<!-- END GENERATED -->

Initialize the process-global GPU backend and tell whether it got a device.

## Details

- Returns `Promise<boolean>`: `true` when the shared backend reached a ready device, `false` when no WebGPU adapter is available in this environment.
- Without WebGPU (any Node process) the promise resolves `false` and backend selection keeps the JS path, so a caller can `await` it once at startup and fall back silently.

## Examples

### Basic Examples

```ts
// const ready = await initializeGlobalGPUBackend();
// ready === false; // a Node process: no WebGPU adapter
```

## See Also

[`getGlobalGPUBackend`](getGlobalGPUBackend.md), [`destroyGlobalGPUBackend`](destroyGlobalGPUBackend.md), [`initializeGlobalGPU`](<../../../gpu/(root)/d-s/initializeGlobalGPU.md>).
