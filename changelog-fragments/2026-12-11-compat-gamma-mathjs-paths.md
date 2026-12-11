### Fixed

- compat `gamma` now matches mathjs 15.3.0 for real numbers below 0.5 (reflection with `Math.sin` of the rounded product, e.g. `gamma(-3.3)`) and for BigNumber integers (the mathjs factorial product at a raised precision, and `n - 1` rounded to the precision, e.g. `gamma(bignumber(100))` and low precisions). The native kernels answer every other input (#2669 part 1, gamma row).
