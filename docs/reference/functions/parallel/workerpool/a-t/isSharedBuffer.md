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

Type guard for values backed by a `SharedArrayBuffer`.

## Details

- Returns true for a `SharedArrayBuffer` and for a `Float64Array`, `Int32Array` or other `ArrayBufferView` whose `.buffer` or `.buffer`'s instance is a `SharedArrayBuffer`.
- The guard returns false for an ordinary ArrayBuffer-backed view, so callers route shared-memory data to the shared path and detached... (no detached case here)

## Examples

### Basic Examples

```ts
isSharedBuffer(new SharedArrayBuffer(8)); // => true
isSharedBuffer(new Float64Array(2)); // => false
```

Also on a view over a shared buffer:

```ts
const shared = createSharedFloat64Array(2);
isSharedBuffer(shared); // => true
```

## See Also

[`createSharedFloat64Array`](createSharedFloat64Array.md) builds the view the guard accepts, and [`canUseSharedMemory`](canUseSharedMemory.md) decides whether that call can succeed.
