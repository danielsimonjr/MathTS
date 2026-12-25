# createBackendManager

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/BackendManager.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/BackendManager.ts)

**Surfaces:** package root

**Usage**

```ts
createBackendManager(hints?: ExtendedBackendHints): BackendManager
```

<!-- END GENERATED -->

Create a `BackendManager` with custom backend-selection hints.

## Details

- The returned manager selects backends per operation: an explicitly preferred backend when ready, then the GPU above its threshold, then WASM above its threshold, otherwise the JS backend. Small problem sizes stay on `js`:
- `hints` merge over the configuration view (`wasmThreshold`, `gpuThreshold`, per-operation thresholds of `multiply` / `decomposition` / `transpose`, `autoSIMD`, `fallbackOnError`), so one omitted field keeps its configured value.
- The manager follows configuration changes through its subscription; `destroy()` detaches that subscription when the manager is dropped.

## Examples

### Basic Examples

```ts
const bm = createBackendManager({ wasmThreshold: 10 });
bm.getHints().wasmThreshold; // => 10
bm.selectBackend(16).type; // => 'js'
bm.destroy();
```

## See Also

[`createParallelBackend`](createParallelBackend.md), [`createWASMBackend`](createWASMBackend.md), [`createGPUMatrixBackend`](createGPUMatrixBackend.md).
