---
'@danielsimonjr/mathts-statistics': patch
'@danielsimonjr/mathts-functions': patch
---

Route wide-design `ols` and `ridge` normal equations (`XᵀX` and `Xᵀy`) through `backendManager.multiply` (WASM SIMD GEMM) at `p²n >= 13,824` flops when WASM is initialized and deterministic mode is off (Wave 2.2, Refs #1803).
