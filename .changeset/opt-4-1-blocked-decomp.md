---
'@danielsimonjr/mathts-matrix': patch
---

Accelerate `lu`, `cholesky`, and `qr` at leading dimension >= 256 with right-looking blocked factorizations routing trailing updates through the synchronous WASM SIMD GEMM when WASM is initialized and deterministic mode is off (Refs #1803).
