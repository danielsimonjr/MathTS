### Changed

- functions: the public `expm` alias of `matrixExpm` is now re-exported by the `typed/` barrel, and `typed/matrix-ops.ts` registers it on the factory scope; `factories/index.ts` no longer imports `typed/matrix-ops.ts`, removing one `factoriesImportsTyped` edge from the layer baseline. No behaviour or export change (Refs #2682).
