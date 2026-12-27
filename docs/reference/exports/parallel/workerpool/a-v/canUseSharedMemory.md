# canUseSharedMemory

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
canUseSharedMemory(): boolean
```

**See Also:** [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`isSharedBuffer`](isSharedBuffer.md)
<!-- END GENERATED -->

Whether the process can use shared memory.

## Details

- `canUseSharedMemory()` is synchronous and answers for the current runtime: `true` in Node, where `SharedArrayBuffer` exists and needs no headers, and in a browser only when `crossOriginIsolated` is `true`.
- In a browser without the `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` headers the global may still exist, but instantiating it throws; the function returns `false` there, before a constructor call can fail.
- A runtime without `SharedArrayBuffer` at all reports `false`. Use the answer to pick a transfer strategy before any pool is built.

## Examples

### Basic Examples

```ts
canUseSharedMemory(); // => true
```

## See Also

[`createSharedBuffer`](createSharedBuffer.md) and [`createSharedFloat64Array`](createSharedFloat64Array.md) throw when this check is `false`, and [`getCapabilities`](getCapabilities.md) reports the field as `sharedArrayBuffer`.
