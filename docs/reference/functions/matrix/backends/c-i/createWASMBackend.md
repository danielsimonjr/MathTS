# createWASMBackend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/wasm/WASMBackend.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/wasm/WASMBackend.ts)

**Surfaces:** package root

**Usage**

```ts
createWASMBackend(config?: WASMBackendConfig): WASMBackend
```

<!-- END GENERATED -->

Create an AssemblyScript WASM matrix backend with a custom configuration.

## Details

- Returns a new `WASMBackend` owned by the caller; the package-global `wasmBackend` stays untouched.
- A fresh backend starts uninitialized: `isReady()` is `false` until its `initialize` has compiled the `mathts-as.wasm` module (an explicit `await backendManager.initialize()` on the manager; the construction alone never loads WASM).
- While not ready, backend selection ([`createBackendManager`](createBackendManager.md)) keeps the JS path, so an un-loaded module degrades silently rather than failing.

## Examples

### Basic Examples

```ts
const own = createWASMBackend();
own.isReady(); // => false
```

## See Also

[`createBackendManager`](createBackendManager.md), [`detectWasmFeatures`](detectWasmFeatures.md), [`createGPUMatrixBackend`](createGPUMatrixBackend.md).
