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

- Returns a `Transfer` descriptor whose `message` is the array and whose `transfer` list is `typedArray.buffer`. Works with `Float32Array`, `Int32Array`, `Uint8Array` and every other `ArrayBufferView` on an `ArrayBuffer`.
- [`transferFloat64`](transferFloat64.md) is the `Float64Array` spelling of the same descriptor.

## Examples

### Basic Examples

```ts
const td = transferTypedArray(Int32Array.from([5, 6]));
Array.from(td.message); // => [5, 6]
td.message.constructor.name; // => 'Int32Array'
```

## See Also

[`transferFloat64`](transferFloat64.md) is the double-precision spelling, and [`transferArrayBuffer`](transferArrayBuffer.md) marks the raw buffer.
