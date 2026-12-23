---
'@danielsimonjr/mathts-matrix': minor
'@danielsimonjr/mathts-linalg': minor
'@danielsimonjr/mathts-arithmetic': minor
'@danielsimonjr/mathts-core': minor
'@danielsimonjr/mathts-functions': minor
---

Add the second part of the linear algebra parity work (#1704):

- Exact and canonical forms: `HermiteReduce`, `HermiteDecomposition`, `SmithReduce`, `SmithDecomposition`, `PolynomialHermiteReduce`, `PolynomialHermiteDecomposition`, `PolynomialSmithReduce`, `PolynomialSmithDecomposition`, `PopovDecomposition`, `JordanReduce`, `FrobeniusReduce`, `FrobeniusDecomposition`, `RankDecomposition`, `RangeSpace`, `DrazinInverse`, `LDLDecomposition`, `PfaffianDet`, `EigenvalueDecomposition` and `OrderedSchurDecomposition`.
- Banded, circulant and Toeplitz problems and orthogonal factors: `eigBanded`, `eigvalsBanded`, `eighTridiagonal`, `eigvalshTridiagonal`, `solvehBanded`, `solveCirculant`, `matmulToeplitz`, `pinvh`, `cossin`, `diagsvd`, `qrMultiply`, `orthogonalProcrustes` and `matrixBalance`.
- Matrix functions: `coshm`, `sinhm`, `tanhm`, `tanm`, `expmFrechet` and `expmCond`.
- Stacks of arrays: `matvec` (the flat form stays), `vecmat`, `vecdot`, `multiDot`, `tensorinv`, `tensorsolve`, `matrixTranspose`, `pagepinv`, `pagelsqminnorm`, and the offset and axes of `diagonal`.
- Symbolic and structured arrays, cones, padding and lookups: `Vectors`, `Matrices`, `VectorSymbol`, `MatrixSymbol`, the four `Symbolic*Array` constructors, `Indexed`, `SymmetrizedArray`, `Symmetrize`, `TensorWedge`, `VectorGreater`, `VectorGreaterEqual`, `VectorLess`, `VectorLessEqual`, `PadLeft`, `PadRight`, `UnitVector`, `TargetStructure`, `Span`, `NonThreadable`, `vec` and `vhlookup`.
- `NMaxValue` and `NArgMax`, the option `normalized` of `OrthogonalMatrixQ` and `UnitaryMatrixQ`, and the name `LinAlgError` for `NumericError`.
