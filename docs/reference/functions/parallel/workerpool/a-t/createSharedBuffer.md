# createSharedBuffer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
createSharedBuffer(byteLength: number): SharedArrayBuffer
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`initializePool`](initializePool.md)
<!-- END GENERATED -->

Allocates a `SharedArrayBuffer` of a given byte length.

## Details

- Returns a fresh `SharedArrayBuffer(byteLength)`. Throws an `Error` when `SharedArrayBuffer` is unavailable — in the browser, that means the `Cross-Origin-Isolation` headers are missing — with a message that names the requirement.
- Node reports `canUseSharedMemory()` true by default, so the call succeeds there without extra setup.

## Examples

### Basic Examples

```ts
createSharedBuffer(32).byteLength; // => 32
```

## See Also

[`createSharedFloat64Array`](createSharedFloat64Array.md) wraps a length in elements, and [`canUseSharedMemory`](canUseSharedMemory.md) decides availability first.
