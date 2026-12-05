### Fixed

- Link the named `ImmutableDenseMatrix.prototype` to the named `DenseMatrix` owned boxed prototype so `ImmutableDenseMatrix.prototype.constructor === DenseMatrix`, `instanceof DenseMatrix` succeeds for named immutable matrices, `Index` dimensions, and revived values, and named `DenseMatrix` subclasses preserve boxed string-array storage alongside native numeric storage (#2432).
