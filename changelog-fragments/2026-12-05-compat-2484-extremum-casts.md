### Changed

- Replace `as CompatExtremum`, `as CompatSum`, and redundant `as PublicMean` type assertions in `compat/src/shims.ts` with overload-typed wrapper factories that preserve typed-function metadata, and remove inner type assertions in `std` (#2484).
