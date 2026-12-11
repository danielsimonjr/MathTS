### Changed

- `functions`: the `fractionPart` builder behind `num`/`den` moved from `typed/fraction-parts.ts` to `shared/fraction-part.ts`, so `factories/index.ts` no longer imports `typed/` for it (one `factoriesImportsTyped` baseline edge removed). No public export changes (Refs #2682, Refs #1855).
