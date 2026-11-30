### Fixed

- **Native `chain` has a method for every factory function:** `chain(x)` of `@danielsimonjr/mathts-functions` had methods only for the factories registered before the `Chain` class (tier 11 of `factories/index.ts`), so `chain(5).subtract(2)`, `.divide`, `.mean`, `.std`, `.norm`, `.zeta` and `.simplify` threw `... is not a function`. The first chain now adds a lazy proxy for every factory-scope function it lacks; existing chain methods are unchanged. 17 mathjs functions (`bin`, `hex`, `sparse`, ...) are still not chain methods. Found by the native-parity harness.

### Added

- **Native-parity harness against mathjs 15.3.0 (`functions/tests/native-parity/`):** a self-shrinking gate that calls every signature of the 240 mathjs typed functions natively and on the mathjs oracle (2,039 signatures), and checks names, class surfaces and 103 features. The current gaps, reviewed verdicts and documented decisions are pinned in `baseline/*.json`; a fix must remove its entries. Regenerate with `bun run --cwd functions parity:native:write`. The audit is `docs/reports/2026-11-30-native-mathjs-parity-audit.md`.
