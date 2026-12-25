# transferTypedArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
transferTypedArray(typedArray: ArrayBufferView & { buffer: ArrayBuffer; }): Transfer
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md)
<!-- END GENERATED -->

Marks a typed array of any element type for zero-copy transfer to a worker.

## Details

- `transferTypedArray(typedArray)` returns a `Transfer` descriptor whose `message` is the typed array and whose `transfer` list holds its `buffer`, so the pool hands the buffer to the worker with no structured-clone copy. `Float32Array`, `Uint8Array`, `Int32Array` — any `ArrayBufferView` over an `ArrayBuffer` works.
- The transfer moves ownership of the buffer and detaches it in the sender; a `SharedArrayBuffer` view cannot take the path, because transferables must be ordinary buffers.
- Prefer [`transferFloat64`](transferFloat64.md) for the `Float64` kernels, since this helper documents no element type on its own.

## Examples

### Basic Examples

```ts
const view = new Uint8Array(new ArrayBuffer(4));
const t = transferTypedArray(view);
t.message === view; // => true
t.transfer[0] === view.buffer; // => true
```

## See Also

[`transferFloat64`](transferFloat64.md) is the `Float64` form, and [`isSharedBuffer`](isSharedBuffer.md) separates shared from transferable memory.
