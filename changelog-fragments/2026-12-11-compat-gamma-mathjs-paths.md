### Fixed

- compat `gamma` now matches mathjs 15.3.0 for real numbers below 0.5 (reflection with `Math.sin` of the rounded product, e.g. `gamma(-3.3)`), for BigNumber integers (the mathjs factorial product at a raised precision, and `n - 1` rounded to the precision, e.g. `gamma(bignumber(100))` and low precisions) and for Complex values (a Complex with im = 0 returns the real gamma as a number; otherwise the mathjs Lanczos runs on the compat Complex). The native kernels answer every other input (#2669 part 1, gamma row).
- compat's typed-function 4.2.1 signature comparator is shared between the dispatch-order emulation and the typed-error emulation instead of being kept twice.
