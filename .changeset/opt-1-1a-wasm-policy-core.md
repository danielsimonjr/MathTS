---
'@danielsimonjr/mathts-core': patch
'@danielsimonjr/mathts-matrix': patch
'@danielsimonjr/mathts-functions': patch
---

Move the measured WASM dispatch policy (`wasm-policy.ts`) and elementwise WASM bridge (`wasm-elementwise.ts`, including `WASM_ELEMENTWISE_OPS` / `WasmElementwiseOp`) into `@danielsimonjr/mathts-core/internal` beside `WasmModuleLoader`, with thin re-exports in `functions` and `matrix` so both `functions` and `tensor` share one policy, deterministic-mode gate, and loaded WASM singleton with zero behavior change (Refs #1803 Wave 1.1a).
