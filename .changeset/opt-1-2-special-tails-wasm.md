---
'@danielsimonjr/mathts-wasm': patch
'@danielsimonjr/mathts-core': patch
'@danielsimonjr/mathts-functions': patch
---

Add pointer-ABI AssemblyScript array drivers (`chebyshev_t_ptr`, `legendre_p_ptr`) and measured `WASM_DISPATCH_POLICY` bands (`min: 1024`) for `chebyshevT` and `legendreP` on `Float64Array` inputs when WASM is loaded (Refs #1803).
