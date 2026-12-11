### Changed

- `@danielsimonjr/mathts-functions`: `src/index.ts` now re-exports only the declared barrels plus the `to`/`toBest` tie-break. The 13 former direct re-exports (descriptive statistics, linalg extras, optimization, clustering, filter design, FFT helpers, uncertainty propagation) moved into `native/index.ts`, and the expression entry points (`evaluate`, `parse`, `compile`, `parser`, ...) and `SimplifyOptions` into `support/index.ts`. The public export set and each export's implementation are unchanged; the `directIndexExports` layer baseline is now empty (Refs #2682).
