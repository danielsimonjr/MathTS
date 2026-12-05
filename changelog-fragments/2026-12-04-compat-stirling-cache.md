### Fixed

- Preserve per-instance `stirlingS2` BigNumber cache behavior above 10,000 cells (up to the 300,000-cell guard) across precision and `maxE` changes in `createRoundedStirlingS2` while keeping native exact `stirlingS2` unchanged.
