### Changed

- `functions`: the scalar-search modules (`scalar-*`, `pareto-front`, `numeric-equivalence`, `fit-scalar`, `grad-forward`) move into `src/native/scalar/` and are re-exported through the `native/` barrel; `sample-reductions`, `sample-gradient` and `numeric-derivatives` are re-exported through the `typed/` barrel (#2682). The public export surface and the dist worker paths are unchanged.
- `functions`: `native/scalar/scalar-search.ts` no longer imports `factories/`; `factories/index.ts` injects `simplifyScalar` through `setScalarSimplifier` (`native/scalar/scalar-simplifier.ts`), so the `nativeImportsFactories` layer baseline is empty (#2682).
