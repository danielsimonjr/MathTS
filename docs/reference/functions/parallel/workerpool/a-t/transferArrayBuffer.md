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

Marks a raw `ArrayBuffer` for zero-copy transfer to a worker.

## Details

- Returns a `Transfer` descriptor whose `message` is the buffer and whose `transfer` list is that one buffer. Give the descriptor to a worker task so ownership moves instead of the bytes being copied.
- The buffer is detached on the sending side once the transfer happens. [`transferFloat64`](transferFloat64.md) and [`transferTypedArray`](transferTypedArray.md) wrap typed arrays instead.

## Examples

### Basic Examples

```ts
const tb = transferArrayBuffer(new ArrayBuffer(8));
tb.message.byteLength; // => 8
```

## See Also

[`transferFloat64`](transferFloat64.md) wraps a `Float64Array`, and [`transferTypedArray`](transferTypedArray.md) any typed array.
