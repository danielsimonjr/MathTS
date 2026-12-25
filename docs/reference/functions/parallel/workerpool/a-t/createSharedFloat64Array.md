# createSharedFloat64Array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
createSharedFloat64Array(length: number): Float64Array
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`initializePool`](initializePool.md)
<!-- END GENERATED -->

Allocates a `Float64Array` backed by a fresh `SharedArrayBuffer`.

## Details

- The view holds `length` doubles; its buffer is a fresh `SharedArrayBuffer` of `length * 8` bytes. Throws an `Error` when `SharedArrayBuffer` is unavailable (in the browser: `Cross-Origin-Isolation` headers missing).
- Several workers can read and write the view without a copy or a transfer, given synchronization through `Atomics`.
- Use [`isSharedBuffer`](isSharedBuffer.md) to route the result to the shared-memory path.

## Examples

### Basic Examples

```ts
const shared = createSharedFloat64Array(4);
shared.length; // => 4
shared.buffer instanceof SharedArrayBuffer; // => true
```

## See Also

[`createSharedBuffer`](createSharedBuffer.md) allocates the raw byte buffer, and [`canUseSharedMemory`](canUseSharedMemory.md) decides availability first.
