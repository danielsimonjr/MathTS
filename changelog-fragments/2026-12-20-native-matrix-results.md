### Changed

- **Breaking change (#2005).** Numeric results of `concat`, `kron`, `diff`, `gcd` and `nthRoot` preserve native matrix storage. Row correlations from `corr` use a native dense vector. For nonempty native matrices, `lyap`, `sqrtm`, `sylvester` and `pow` return native dense matrices. Replace boxed `size()` with dense `shape` or sparse `rows` and `cols`. Replace boxed `valueOf()` with `toArray()`. Use `toFlatArray()` for vectors. The boolean masks from `isPrime` and `equalText` stay boxed.
