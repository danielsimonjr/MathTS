### Changed

- Compat now uses the functions factories for `lyap`, `pinv`, and `corr`. The `corr` adapter preserves mathjs result types and empty-row errors (#1855, #2669).
- Add default export condition to @danielsimonjr/mathts-numbers/internal for Node
  equire() compatibility (#2669).
