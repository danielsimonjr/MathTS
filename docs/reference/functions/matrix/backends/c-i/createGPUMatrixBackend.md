# createGPUMatrixBackend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/gpu/GPUMatrixBackend.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/gpu/GPUMatrixBackend.ts)

**Surfaces:** package root

**Usage**

```ts
createGPUMatrixBackend(config?: GPUMatrixBackendConfig): GPUMatrixBackend
```

<!-- END GENERATED -->

Create a WebGPU matrix backend with a custom configuration.

## Details

- Returns a new `GPUMatrixBackend` owned by the caller; the package-global `gpuMatrixBackend` stays untouched, in contrast to [`getGlobalGPUBackend`](getGlobalGPUBackend.md), which hands out the shared instance.
- `config` carries the backend's options; without it the backend holds its default configuration and starts uninitialized until its `initialize` runs (an explicit opt-in; `BackendManager` never registers it implicitly).
- Because a WebGPU tier needs an initialized device, callers that never initialize it get the plain JS behavior everywhere.

## Examples

### Basic Examples

```ts
const own = createGPUMatrixBackend();
own.isReady(); // => false
```

## See Also

[`getGlobalGPUBackend`](getGlobalGPUBackend.md), [`initializeGlobalGPUBackend`](initializeGlobalGPUBackend.md), [`createWASMBackend`](createWASMBackend.md).
