# @danielsimonjr/mathts-workerpool API Reference

Worker pool management for MathTS parallel computations.

workerpool has no MathTS workspace dependency. It provides MathWorkerPool, shared-memory and transfer helpers, and WASM capability checks. parallel builds ComputePool on it.

- **Package:** `@danielsimonjr/mathts-workerpool` 0.6.0
- **Directory:** `packages/workerpool/`
- **Dependencies:** `workerpool`
- **Entry points:** `.`, `./worker`, `./package.json`

## Installation

```bash
npm install @danielsimonjr/mathts-workerpool
```

## Exports

31 exported names, read from the built entry of this package.

### class (1)

`MathWorkerPool`

### function (27)

`Transfer`, `assertArrayData`, `canUseSharedMemory`, `canUseWasm`, `chunkPairTyped`, `chunkTyped`, `createSharedBuffer`, `createSharedFloat64Array`, `forEachMultiIndex`, `getCapabilities`, `getPoolStats`, `getWasmFeatures`, `initWorkerWasm`, `initializePool`, `isSharedBuffer`, `isWorkerWasmAvailable`, `matmulSequential`, `resolveDefaultWorkerScript`, `tensordotRange`, `terminatePool`, `toArrayData`, `toFloat64Data`, `toInt32Data`, `transferArrayBuffer`, `transferFloat64`, `transferTypedArray`, `viteDepsWorkerFallback`

### number (1)

`MIN_WORKER_CHUNK`

### object (2)

`DEFAULT_WORKER_CONFIG`, `mathWorkerPool`

## Entry point `./worker`

This entry is the worker-thread script that the pool loads. Its declaration file exports no names.

## See also

- [packages/workerpool/README.md](../../packages/workerpool/README.md) — package README
- [API index](./README.md)
