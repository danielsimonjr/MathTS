### Fixed

- **Constructor reflection matches mathjs 15.3.0 (Refs #1855, Refs #2432):** named `DenseMatrix` and `SparseMatrix` instances use that constructor's `.prototype`, including after clone, arithmetic, and JSON. `new DenseMatrix(2, 2)` throws `Invalid datatype`, and a subclass instance keeps the subclass prototype. Sparse own keys follow mathjs assignment order (array construction versus CSC, clone, and JSON). `Object.getOwnPropertyNames(unit('5 cm'))` omits `cycles` and `_exactSI`.
