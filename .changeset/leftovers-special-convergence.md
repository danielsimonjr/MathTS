---
'@danielsimonjr/mathts-core': patch
'@danielsimonjr/mathts-functions': patch
'@danielsimonjr/mathts-statistics': patch
'@danielsimonjr/mathts-wasm': patch
---

Fix special functions that returned a wrong value without a message where a series, a continued fraction or a quadrature stopped at a fixed number of terms, and numeric `limit` where its samples had not converged.
