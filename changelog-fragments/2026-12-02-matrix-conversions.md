### Fixed

- Numerator, denominator, scalar conversions, combinations and permutations accept concrete dense and sparse matrices through function calls and expressions. Numeric counts keep their concrete storage. Results with bigint, decimal, fractional, complex, boolean or string entries use boxed matrices of the same storage format. Sparse structural zeros read back as numeric zero.
- Converting concrete matrices to sparse storage produces an independent matrix and retains NaN entries.
