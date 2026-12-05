### Fixed

- Fixed `createCompatDiag` in `@danielsimonjr/mathts-compat` to inspect only the input vector/matrix (`args[0]`) rather than the diagonal offset `k` when deciding whether to promote structural zeros to `BigNumber`.

### Tests

- Added 129 positive pinned overload witnesses for matrix construction and manipulation functions (`range`, `identity`, `diag`, `matrix`, `sparse`, `ones`, `zeros`, `size`, `subset`, `reshape`, `squeeze`, `flatten`, `concat`, `transpose`, `ctranspose`, `matrixFromFunction`, `matrixFromColumns`, `matrixFromRows`, `getMatrixDataType`) in `compat/tests/parity/named-matrix-construct-overload-witnesses.json` (Refs #1855).
