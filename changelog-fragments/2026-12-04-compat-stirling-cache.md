### Fixed

- Preserve per-instance `stirlingS2` BigNumber cache behavior above 10,000 cells across precision and `maxE` changes in `@danielsimonjr/mathts-compat` using a two-lane compact/observed cache while keeping native `stirlingS2` exact.
