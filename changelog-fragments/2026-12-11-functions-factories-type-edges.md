### Changed

- `functions`: `factories/index.ts` and `factories/evaluate.ts` read the `BridgeMatrix` and `Public*` call-signature types from the declaration files in `functions/types/` instead of through `typed/public-type-exports.ts`, removing two `factories/` → `typed/` layer edges (`factoriesImportsTyped` 9 → 7). No runtime or public-surface change (#2682).
