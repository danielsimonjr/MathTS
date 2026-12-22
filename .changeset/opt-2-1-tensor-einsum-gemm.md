---
'@danielsimonjr/mathts-tensor': patch
---

Lower eligible 2-operand `float64` `Tensor.einsum` contractions (string subscripts, transposed/batched/ellipsis/higher-rank patterns, pairwise multi-operand steps, and structured `EinsumSpec` / `tensordot` / `contract`) to `backendManager.multiply` (AssemblyScript WASM SIMD GEMM) at per-GEMM flops `M * K * N >= 13,824` when WASM is initialized and deterministic mode is off, keeping smaller, non-GEMM, non-`float64`, and deterministic contractions on pure TypeScript (Refs #1803 Wave 2.1).
