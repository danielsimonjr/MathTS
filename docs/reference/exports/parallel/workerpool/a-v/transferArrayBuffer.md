# transferArrayBuffer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
transferArrayBuffer(buffer: ArrayBuffer): Transfer
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md)
<!-- END GENERATED -->

Marks an `ArrayBuffer` for zero-copy transfer to a worker.

## Details

- `transferArrayBuffer(buffer)` returns a `Transfer` descriptor whose `message` is `buffer` itself and whose `transfer` list holds the same buffer, so the pool moves ownership to the worker thread instead of a structured clone copying the bytes.
- A transferred buffer is detached in the sender: plan the ownership before the call, and read the result back from the worker's return value when the kernel hands a buffer back.
- A shared buffer cannot take this path — a transferable must be an ordinary `ArrayBuffer`; [`isSharedBuffer`](isSharedBuffer.md) tells the two apart.

## Examples

### Basic Examples

```ts
const buffer = new ArrayBuffer(8);
const t = transferArrayBuffer(buffer);
t.message === buffer; // => true
t.transfer.length; // => 1
```

## See Also

[`transferFloat64`](transferFloat64.md) and [`transferTypedArray`](transferTypedArray.md) wrap typed arrays, and [`isSharedBuffer`](isSharedBuffer.md) separates shared from transferable memory.
