# createParallelBackend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/ParallelBackend.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/ParallelBackend.ts)

**Surfaces:** package root

**Usage**

```ts
createParallelBackend(config?: ParallelBackendConfig): ParallelBackend
```

<!-- END GENERATED -->

Create a workerpool-parallel matrix backend with a custom configuration.

## Details

- Returns a new `ParallelBackend`; the package-global `parallelBackend` (which binds the shared `computePool`) stays untouched.
- Without a `config.pool` the backend falls back to the shared compute pool, so a caller can hand it its own pool for isolation.
- The backend reports `"parallel"` as its type and is selectable through a `BackendManager` created with [`createBackendManager`](createBackendManager.md).

## Examples

### Basic Examples

```ts
const pb = createParallelBackend();
pb.type; // => 'parallel'
```

## See Also

[`createBackendManager`](createBackendManager.md), [`createGPUMatrixBackend`](createGPUMatrixBackend.md), [`createWASMBackend`](createWASMBackend.md).
