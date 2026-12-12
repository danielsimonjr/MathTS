### Changed

- `functions`: removed the unused `setUnion` member of the internal `factory_compatBridge` and its `compatSetUnion` variant in `typed/set.ts`; compat's `setUnion` is the mathjs factory port. `factories/index.ts` no longer imports `typed/set.ts`, so the `factoriesImportsTyped` layer baseline drops to 4 (Refs #2682, Refs #1855).
