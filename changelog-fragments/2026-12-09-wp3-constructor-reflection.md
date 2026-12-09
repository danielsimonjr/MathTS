### Fixed

- **Constructor reflection matches mathjs 15.3.0 (Refs #1855, Refs #2432):** a named `DenseMatrix` instance's prototype is `DenseMatrix.prototype`. `Object.keys` of `new SparseMatrix([[1]])` lists the same names in the same order as mathjs, including `isZero` and `isZero_Full`. `Object.getOwnPropertyNames(unit('5 cm'))` no longer includes `cycles` or `_exactSI`. Numeric storage, JSON, and arithmetic results are unchanged.
