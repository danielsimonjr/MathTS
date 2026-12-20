### Changed

- The mathjs `isInteger` copies in the compat linear-algebra scope (`pow`, `slu` and the scope `identity`) now use `isInteger` from `@danielsimonjr/mathts-core/internal` (#2844).

### Added

- Added `check:compat-clones`, a renamed-clone guardrail that compares normalized token windows of `compat/src` with the `src` of the native packages, skips imports, re-export lists and name tables, and fails on a copy of native logic that `tools/test/compat-clone-allowlist.json` does not record as a differs-by-design port; it runs in `prepush` and in the CI export-lock step (#2844).
