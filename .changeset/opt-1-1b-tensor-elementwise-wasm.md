---
'@danielsimonjr/mathts-tensor': patch
---

Route contiguous `'float64'` `Tensor` elementwise unary operations (`abs`, `log10`, `log1p`, `sin`, `cos`, `atanh`, `log`, `sec`, and matching built-in `Math.*` callbacks in `Tensor.map`) through `@danielsimonjr/mathts-core/internal`'s measured `WASM_DISPATCH_POLICY` bands (`array_<op>_ptr`) when WASM is already loaded, with exact JS fallback for unloaded WASM, out-of-band sizes, deterministic mode, non-`'float64'` dtypes, and strided views (Refs #1803 Wave 1.1b).
