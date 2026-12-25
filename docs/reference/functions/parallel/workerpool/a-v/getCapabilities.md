# getCapabilities

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
getCapabilities(): WorkerpoolCapabilities
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md) · [`isSharedBuffer`](isSharedBuffer.md)
<!-- END GENERATED -->

Reports the transfer capabilities of the current runtime.

## Details

- `getCapabilities()` returns `{ sharedArrayBuffer, transferable, atomics, crossOriginIsolated, maxWorkers }`. Use it to pick a transfer strategy: `SharedArrayBuffer` (zero-copy shared memory), transferables (zero-copy ownership transfer) or a JSON copy (always works, slower).
- `sharedArrayBuffer` is the answer of [`canUseSharedMemory`](canUseSharedMemory.md); `transferable` and `atomics` read the `ArrayBuffer` and `Atomics` globals; `crossOriginIsolated` is `false` outside a Cross-Origin-Isolated page.
- `maxWorkers` reads `navigator.hardwareConcurrency` in a browser and the `os.cpus()` count elsewhere, and reports `4` when neither is readable. It varies with the machine, so an example does not pin it.

## Examples

### Basic Examples

```ts
const caps = getCapabilities();
caps.transferable; // => true
caps.atomics; // => true
caps.crossOriginIsolated; // => false
typeof caps.maxWorkers; // => 'number'
```

## See Also

[`canUseSharedMemory`](canUseSharedMemory.md) is the `sharedArrayBuffer` field on its own.
