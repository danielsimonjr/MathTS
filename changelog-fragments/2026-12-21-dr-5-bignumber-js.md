### Changed

- **Remove unused `bignumber.js` dependency from `@danielsimonjr/mathts-functions` (#1804, DR-5):** retarget the type-only `BigNumber` imports in `pinv` and `sqrtm` to `@danielsimonjr/mathts-core` and drop `bignumber.js` from `functions/package.json` and `bun.lock`. No runtime or public API change.
