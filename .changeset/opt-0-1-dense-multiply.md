---
'@danielsimonjr/mathts-matrix': patch
---

Route public `DenseMatrix.multiply` and `matrix.multiply` through the AssemblyScript WASM SIMD GEMM kernel at `flops >= 13,824` when the WASM backend is ready and deterministic mode is off, keeping smaller products on raw `Float64Array` `gemmF64` without wrapper allocations (Refs #1803 Wave 0.1).
