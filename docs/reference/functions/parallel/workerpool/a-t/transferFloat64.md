# transferFloat64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
transferFloat64(array: Float64Array): Transfer
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md)
<!-- END GENERATED -->

Marks a `Float64Array` for zero-copy transfer to a worker.

## Details

- Returns a `Transfer` descriptor `{ message, transfer }` where `message` is the array and `transfer` lists `array.buffer`. Give the descriptor to a worker task so the buffer moves with the message instead of being copied.
- A buffer that leaves with the descriptor is detached on the sending side until a worker returns it the same way.
- The typed-array form [`transferTypedArray`](transferTypedArray.md) covers any element type, and [`transferArrayBuffer`](transferArrayBuffer.md) marks a raw buffer.

## Examples

### Basic Examples

```ts
const fd = transferFloat64(Float64Array.from([1, 2, 3]));
fd.message instanceof Float64Array; // => true
Array.from(fd.message); // => [1, 2, 3]
```

## See Also

[`transferTypedArray`](transferTypedArray.md) works with any typed-array element type, and [`transferArrayBuffer`](transferArrayBuffer.md) marks a raw buffer.
