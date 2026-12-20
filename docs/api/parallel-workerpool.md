# Worker pool of @danielsimonjr/mathts-parallel API Reference

Worker pool management for MathTS parallel computations.

The low-level worker pool lives in `parallel/src/workerpool/`. It was the separate `@danielsimonjr/mathts-workerpool` package (`packages/workerpool/`) until that package was merged into `@danielsimonjr/mathts-parallel`. It provides MathWorkerPool, shared-memory and transfer helpers, and WASM capability checks. ComputePool builds on it.

- **Package:** `@danielsimonjr/mathts-parallel`
- **Directory:** `parallel/src/workerpool/`
- **Dependencies:** `workerpool`
- **Entry points:** `.`, `./worker`, `./package.json`

## Installation

```bash
npm install @danielsimonjr/mathts-parallel
```

## Exports

Names exported from `@danielsimonjr/mathts-parallel` that come from the worker pool.

### class (1)

`MathWorkerPool`

### function (27)

`Transfer`, `assertArrayData`, `canUseSharedMemory`, `canUseWasm`, `chunkPairTyped`, `chunkTyped`, `createSharedBuffer`, `createSharedFloat64Array`, `forEachMultiIndex`, `getCapabilities`, `getPoolStats`, `getWasmFeatures`, `initWorkerWasm`, `initializePool`, `isSharedBuffer`, `isWorkerWasmAvailable`, `matmulSequential`, `resolveDefaultWorkerScript`, `tensordotRange`, `terminatePool`, `toArrayData`, `toFloat64Data`, `toInt32Data`, `transferArrayBuffer`, `transferFloat64`, `transferTypedArray`, `viteDepsWorkerFallback`

### number (1)

`MIN_WORKER_CHUNK`

### object (2)

`DEFAULT_WORKER_CONFIG`, `mathWorkerPool`

## Entry point `@danielsimonjr/mathts-parallel/worker`

This entry is the worker-thread script that the pool loads. Its declaration file exports no names.

## See also

- [parallel/README.md](../../parallel/README.md) — package README
- [parallel API reference](./parallel.md)
- [API index](./README.md)
