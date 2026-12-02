### Changed

- **Breaking:** `lsolve`, `usolve` and `lusolve` now return a matrix-package `DenseMatrix` for numeric solutions with a matrix-package `SparseMatrix` coefficient and an Array or matrix-package right-hand side. Use `rows`, `cols` and `toArray()` to inspect the solution. A boxed right-hand side or a solution with exact or complex entries retains boxed storage.
