### Changed

- Compat now uses the functions factories for `lyap`, `pinv`, and `corr`. The `corr` adapter preserves mathjs result types and empty-row errors (#1855, #2669).
- Add default export condition to @danielsimonjr/mathts-numbers/internal for Node
  equire() compatibility (#2669).
- Trim numbers/package.json metadata to stay under its 2,304-byte manifest budget (#2669).
