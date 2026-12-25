# canUseSharedMemory

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
canUseSharedMemory(): boolean
```

**See Also:** [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`initializePool`](initializePool.md)
<!-- END GENERATED -->

Tests synchronously whether the runtime supports shared-memory workers.

## Details

- Returns true only when `SharedArrayBuffer` exists and the context allows its use. In a browser without the `Cross-Origin-Opener-Policy`/`Cross-Origin-Embedder-Policy` headers, `crossOriginIsolated` is false and the answer is false even though `SharedArrayBuffer` is defined.
- Node reports true in the default configuration. Use it (with [`canUseWasm`](canUseWasm.md)) before pool initialization for configuration decisions.
- The [`getCapabilities`](getCapabilities.md) report repeats this answer along with the other runtime features.

## Examples

### Basic Examples

```ts
canUseSharedMemory(); // => true
```

## See Also

[`createSharedFloat64Array`](createSharedFloat64Array.md) throws when this returns false, and [`getCapabilities`](getCapabilities.md) reports it as the `sharedArrayBuffer` field.
