# Parallel Execution Model

Await [`initializePool`](../../functions/arithmetic/arith-dispatch/a-l/initializePool.md) before a batch. Use [`shouldParallelize`](../../functions/arithmetic/arith-dispatch/m-s/shouldParallelize.md) to check eligibility at the global threshold. Await outstanding tasks before calling [`terminatePool`](../../functions/arithmetic/arith-dispatch/t-v/terminatePool.md). After shutdown, initialize the pool again before starting another batch.

[All guides](../../functions.md#domain-guides) · [Export signatures](../../functions.md#complete-export-index)

## Functions

- [`enableGpu`](../../functions/gpu/%28root%29/d-s/enableGpu.md)
- [`getComputePool`](../../functions/arithmetic/arith-dispatch/a-l/getComputePool.md)
- [`initializePool`](../../functions/arithmetic/arith-dispatch/a-l/initializePool.md)
- [`initializeSignal`](../../functions/functions/typed/i-1/initializeSignal.md)
- [`initializeStatistics`](../../functions/statistics/parallel-summaries/i-p/initializeStatistics.md)
- [`isGpuChainSupported`](../../functions/functions/gpu-kernels/e-r/isGpuChainSupported.md)
- [`isWasmLoaded`](../../functions/functions/wasm/i-l/isWasmLoaded.md)
- [`loadWasm`](../../functions/functions/wasm/i-l/loadWasm.md)
- [`shouldParallelize`](../../functions/arithmetic/arith-dispatch/m-s/shouldParallelize.md)
- [`terminatePool`](../../functions/arithmetic/arith-dispatch/t-v/terminatePool.md)
- [`terminateSignal`](../../functions/functions/typed/t-1/terminateSignal.md)
- [`terminateStatistics`](../../functions/statistics/parallel-summaries/q-t/terminateStatistics.md)
