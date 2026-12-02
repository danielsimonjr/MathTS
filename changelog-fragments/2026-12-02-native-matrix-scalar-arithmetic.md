### Changed

- **Breaking change (#2005).** Arithmetic with a matrix-package matrix and a JavaScript number now returns its native dense or sparse class for `add`, `subtract`, `multiply`, `divide` and `mod`. Replace boxed `size()` with dense `shape` or sparse `rows` and `cols`, and use `toArray()` for entries.
