# createSharedFloat64Array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
createSharedFloat64Array(length: number): Float64Array
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`isSharedBuffer`](isSharedBuffer.md)
<!-- END GENERATED -->

Creates a `Float64Array` backed by a new `SharedArrayBuffer`.

## Details

- `createSharedFloat64Array(length)` allocates `length * 8` bytes of shared memory and views them as `Float64`. Every element reads `0` at first.
- It throws when [`canUseSharedMemory`](canUseSharedMemory.md) reports `false`, with the same message as [`createSharedBuffer`](createSharedBuffer.md).
- Every thread that wraps the backing buffer in its own view reads and writes the same elements, with `Atomics` for synchronization.

## Examples

### Basic Examples

```ts
const shared = createSharedFloat64Array(3);
shared.length; // => 3
Array.from(shared); // => [0, 0, 0]
```

## See Also

[`createSharedBuffer`](createSharedBuffer.md) allocates the bytes without a view.
