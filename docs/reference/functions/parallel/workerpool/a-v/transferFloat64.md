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

- `transferFloat64(array)` returns a `Transfer` descriptor whose `message` is `array` and whose `transfer` list holds `array.buffer`, so the pool hands the whole backing buffer to the worker with no structured-clone copy.
- The transfer moves ownership of the buffer, and the sender's buffer detaches; pass a copy when the caller needs to keep the input.
- Only the whole backing buffer transfers. A view into the middle of a larger buffer must be sliced first, or the worker would read the whole span.

## Examples

### Basic Examples

```ts
const array = Float64Array.from([1, 2]);
const t = transferFloat64(array);
t.message === array; // => true
t.transfer[0] === array.buffer; // => true
```

## See Also

[`transferArrayBuffer`](transferArrayBuffer.md) wraps a bare buffer, and [`transferTypedArray`](transferTypedArray.md) works with any typed-array type.
