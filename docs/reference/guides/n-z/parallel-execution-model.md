# Parallel Execution Model

Await [`initializePool`](../../exports/arithmetic/arith-dispatch/a-l/initializePool.md) before a batch. Use [`shouldParallelize`](../../exports/arithmetic/arith-dispatch/m-s/shouldParallelize.md) to check eligibility at the global threshold. Await outstanding tasks before calling [`terminatePool`](../../exports/arithmetic/arith-dispatch/t-v/terminatePool.md). After shutdown, initialize the pool again before starting another batch.

[All guides](../../functions.md#domain-guides) · [Export signatures](../../functions.md#complete-export-index)

## Functions

- [`enableGpu`](../../exports/gpu/%28root%29/d-s/enableGpu.md)
- [`getComputePool`](../../exports/arithmetic/arith-dispatch/a-l/getComputePool.md)
- [`initializePool`](../../exports/arithmetic/arith-dispatch/a-l/initializePool.md)
- [`initializeSignal`](../../exports/functions/typed/i-1/initializeSignal.md)
- [`initializeStatistics`](../../exports/statistics/parallel-summaries/i-p/initializeStatistics.md)
- [`isGpuChainSupported`](../../exports/functions/gpu-kernels/e-r/isGpuChainSupported.md)
- [`isWasmLoaded`](../../exports/functions/wasm/i-l/isWasmLoaded.md)
- [`loadWasm`](../../exports/functions/wasm/i-l/loadWasm.md)
- [`shouldParallelize`](../../exports/arithmetic/arith-dispatch/m-s/shouldParallelize.md)
- [`terminatePool`](../../exports/arithmetic/arith-dispatch/t-v/terminatePool.md)
- [`terminateSignal`](../../exports/functions/typed/t-1/terminateSignal.md)
- [`terminateStatistics`](../../exports/statistics/parallel-summaries/q-t/terminateStatistics.md)
