# isSharedBuffer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
isSharedBuffer(value: unknown): value is SharedArrayBuffer | ArrayBufferView
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md)
<!-- END GENERATED -->

Checks whether a value is shared memory or a view of shared memory.

## Details

- `isSharedBuffer(value)` returns `true` for a `SharedArrayBuffer` and for a `Float64Array`, `Int32Array` or any other `ArrayBufferView` whose `buffer` is a `SharedArrayBuffer`, and `false` for everything else — a plain `ArrayBuffer`, its views, and non-objects.
- Pool code that transfers with transferables must not also copy a shared buffer; the check picks the right transfer path for a buffer.

## Examples

### Basic Examples

```ts
const shared = isSharedBuffer(new SharedArrayBuffer(8));
const sharedView = isSharedBuffer(new Float64Array(new SharedArrayBuffer(16)));
const plainView = isSharedBuffer(new Float64Array(4));
shared; // => true
sharedView; // => true
plainView; // => false
isSharedBuffer(5); // => false
```

## See Also

[`createSharedBuffer`](createSharedBuffer.md) and [`createSharedFloat64Array`](createSharedFloat64Array.md) allocate the buffers this check recognizes, and [`canUseSharedMemory`](canUseSharedMemory.md) answers for the runtime.
