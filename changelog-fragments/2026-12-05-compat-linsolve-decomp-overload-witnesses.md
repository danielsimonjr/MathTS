### Compatibility

- Fix `lup(DenseMatrix)` and `lup(SparseMatrix)` to expose a `toString` method named `toString` (matching MathJS 15.3.0), and add 64 positive pinned overload witnesses across `lusolve`, `lsolve`, `lsolveAll`, `usolve`, `usolveAll`, `sylvester`, `lyap`, `eigs`, `lup`, `qr`, `slu`, `schur`, `sqrtm`, and `expm`.
