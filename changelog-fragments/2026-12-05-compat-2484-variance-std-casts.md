### Changed

- Replace the outer `as CompatVariance` and `as CompatStd` type assertions in `compat/src/shims.ts` with overload-typed wrapper factories (`createCompatVariance`, `createCompatStd`) in `compat/src/compat-dispersion-types.ts` that preserve typed-function metadata (#2484).
