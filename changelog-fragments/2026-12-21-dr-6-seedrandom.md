### Changed

- **Inline ARC4-drop[256] PRNG and drop `seedrandom` dependency (#1804, DR-6):** `@danielsimonjr/mathts-statistics` now uses an inlined ARC4-drop[256] generator bit-for-bit identical to `seedrandom@3.0.5`'s default export, removing the `seedrandom` runtime dependency. Seeded `random`, `randomInt`, `pickRandom`, and `createRng` sequences are unchanged; `null` seeds stay unreproducible.
