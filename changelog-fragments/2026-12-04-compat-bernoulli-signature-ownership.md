### Fixed

Direct calls to `bernoulli.signatures` (`bigint`, `Fraction`, and `BigNumber`) now return values owned by the compatibility instance's `Fraction` and `BigNumber` constructors and isolate per-instance BigNumber caches.
