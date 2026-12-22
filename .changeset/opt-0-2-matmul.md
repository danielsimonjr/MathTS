---
'@danielsimonjr/mathts-arithmetic': patch
---

Route flat synchronous `matmul(a, aRows, aCols, b, bCols)` through the AssemblyScript WASM SIMD GEMM kernel at `aRows * aCols * bCols >= 13,824` flops when WASM is initialized (`backendManager.initialize()`), enabled, and deterministic mode is off, staying synchronous at every size and keeping sub-threshold or fallback calls on `matmulSequential` with zero wrapper allocations (Refs #1803 Wave 0.2).
