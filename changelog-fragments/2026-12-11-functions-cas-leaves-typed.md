### Changed

- `@danielsimonjr/mathts-functions`: the polynomial helpers `render-polynomial`, `polynomial-limits`, `polynomial-canonical`, `exact-identity` and `real-roots` moved from `src/cas/` to `src/typed/`, so no module outside `cas/` imports the CAS layer and the `layerImportsCas` baseline of `tools/test/functions-layers.mjs` is empty. `realRoots`, `isolateRealRoots`, `sturmSequence`, `sturmRootCount` and `descartesSignChanges` are now re-exported from `typed/index.ts`; the public export surface is unchanged (Refs #2682).
