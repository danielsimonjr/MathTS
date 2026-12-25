# createSharedBuffer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
createSharedBuffer(byteLength: number): SharedArrayBuffer
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`isSharedBuffer`](isSharedBuffer.md)
<!-- END GENERATED -->

Creates a `SharedArrayBuffer` of a given byte length.

## Details

- `createSharedBuffer(byteLength)` returns a new `SharedArrayBuffer` that several workers can read and write with no serialization and no transfer cost.
- It throws when [`canUseSharedMemory`](canUseSharedMemory.md) reports `false` — in a browser without Cross-Origin-Isolation headers, or on a runtime without `SharedArrayBuffer` — so it never half-creates memory.
- In a browser the memory needs the `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` headers.

## Examples

### Basic Examples

```ts
createSharedBuffer(16).byteLength; // => 16
```

## See Also

[`createSharedFloat64Array`](createSharedFloat64Array.md) allocates and views in one step, and [`isSharedBuffer`](isSharedBuffer.md) recognizes the result.
