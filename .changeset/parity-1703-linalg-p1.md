---
'@danielsimonjr/mathts-matrix': minor
'@danielsimonjr/mathts-linalg': minor
'@danielsimonjr/mathts-tensor': minor
'@danielsimonjr/mathts-arithmetic': minor
'@danielsimonjr/mathts-functions': minor
---

Implement linear algebra options, batched/page operations, and missing decompositions parity part 1 (#1703): Cholesky/LU/QR/Schur/SVD/structured decompositions (`chol`, `cholFlag`, `choFactor`/`cho_factor`, `choSolve`/`cho_solve`, `choleskyBanded`/`cholesky_banded`, `choSolveBanded`/`cho_solve_banded`, `luFactor`/`lu_factor`, `planerot`, `qrUpdate`/`qrInsert`/`qrDelete` + aliases, `ordschur`, `ordqz`, `ordeig`, `rsf2csf`, `cdf2rdf`, `eigh`, `eigvalsh`, `svdvals`, `eigsK`, `gsvd`, `condeig`, `svdappend`, `svdsketch`, `balance`, `bunchKaufman`, `coreNilpotentDecomposition`, `clarksonWoodruffTransform`), extended options on `cholesky`, `qr`, `svd`, `cond`, `lstsq`, `eig`, `eigvals`, `schur`, `ldl`, `linsolve`, `funm`, `norm`, and `outer`, matrix utilities (`adjugate`, `minors`, `permanent`, `bandwidth`, `rcond`, `normest`, `vecnorm`, `expmv`, `lscov`, `decomposition`, `mpower`, `innerProduct`, `traceOffset`, `Band`, `CenterArray`, `ComponentExpand`), and MATLAB/NumPy/Wolfram page and batched linear algebra operations (`page*`, `*Batched`, `Array*`).
