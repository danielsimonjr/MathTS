### Changed

- `functions`: the CAS modules (`typed/cas.ts`, `cas-integration.ts`) move to `src/cas/` behind a new `cas/index.ts` barrel, its own layer above the expression evaluator. `src/index.ts` re-exports the barrel instead of three direct modules; the public export surface is unchanged. The layer checker gains a `layerImportsCas` rule with the nine pre-existing leaf imports baselined (#2682).
