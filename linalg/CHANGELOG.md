# @danielsimonjr/mathts-linalg

## 0.4.0

### Minor Changes

- 8086028: Implement linear algebra options, batched/page operations, and missing decompositions parity part 1 (#1703): Cholesky/LU/QR/Schur/SVD/structured decompositions (`chol`, `cholFlag`, `choFactor`/`cho_factor`, `choSolve`/`cho_solve`, `choleskyBanded`/`cholesky_banded`, `choSolveBanded`/`cho_solve_banded`, `luFactor`/`lu_factor`, `planerot`, `qrUpdate`/`qrInsert`/`qrDelete` + aliases, `ordschur`, `ordqz`, `ordeig`, `rsf2csf`, `cdf2rdf`, `eigh`, `eigvalsh`, `svdvals`, `eigsK`, `gsvd`, `condeig`, `svdappend`, `svdsketch`, `balance`, `bunchKaufman`, `coreNilpotentDecomposition`, `clarksonWoodruffTransform`), extended options on `cholesky`, `qr`, `svd`, `cond`, `lstsq`, `eig`, `eigvals`, `schur`, `ldl`, `linsolve`, `funm`, `norm`, and `outer`, matrix utilities (`adjugate`, `minors`, `permanent`, `bandwidth`, `rcond`, `normest`, `vecnorm`, `expmv`, `lscov`, `decomposition`, `mpower`, `innerProduct`, `traceOffset`, `Band`, `CenterArray`, `ComponentExpand`), and MATLAB/NumPy/Wolfram page and batched linear algebra operations (`page*`, `*Batched`, `Array*`).
- 903097d: Add MATLAB/SciPy special matrix constructors (`magic`, `rosser`, `wilkinson`, `gallery` with 47 named families plus `gallery(3)`/`gallery(5)`, `invpascal`, `fiedler_companion` / `fiedlerCompanion`, `convolution_matrix` / `convolutionMatrix`, and complex/Hermitian 1-argument `toeplitz`), Mathematica image-kernel builders (`BoxMatrix`, `CrossMatrix`, `DiamondMatrix`, `DiskMatrix`, `GaussianMatrix`, `GaborMatrix`, `ShenCastanMatrix`), Mathematica special matrix builders (`CauchyMatrix`, `JordanMatrix`, `PermutationMatrix`, `ReflectionMatrix`, `ScalingMatrix`, `ShearingMatrix`, `SymmetricMatrix`, `HermitianMatrix`, `LowerTriangularMatrix`, `UpperTriangularMatrix`, `OrthogonalMatrix`, `BlockLowerTriangularMatrix`, `BlockUpperTriangularMatrix`), and MATLAB/Mathematica matrix structure predicates (`issymmetric`, `ishermitian`, `isdiag`, `istril`, `istriu`, `isbanded`, `SquareMatrixQ`, `VectorQ`, `SymmetricMatrixQ`, `AntisymmetricMatrixQ`, `HermitianMatrixQ`, `AntihermitianMatrixQ`, `DiagonalMatrixQ`, `LowerTriangularMatrixQ`, `UpperTriangularMatrixQ`, `OrthogonalMatrixQ`, `NormalMatrixQ`, `PositiveDefiniteMatrixQ`, `PositiveSemidefiniteMatrixQ`, `NegativeDefiniteMatrixQ`, `NegativeSemidefiniteMatrixQ`, `IndefiniteMatrixQ`, `DiagonalizableMatrixQ`) (#1705).
- 23e73b6: Add SciPy/MATLAB sparse storage formats (`CsrMatrix`, `CscMatrix`, `CooMatrix`, `DokMatrix`, `LilMatrix`, `DiaMatrix`, `BsrMatrix`, `tocsr`..`tobsr`, `issparse`, `isspmatrix`), sparse constructors (`diags`, `spdiags`, `spones`, `spalloc`, `sprand`, `sprandn`, `sprandsym`, `nonzeros`, `spfun`, `sparseEye`, `sparseBlockDiag`, `sparseKron`, `sparseKronsum`, `sparseHstack`, `sparseVstack`, `sparseBmat`, `sparseFind`, `nnz`, `density`), structural ordering/analysis (`symrcm`, `symamd`, `colamd`, `colperm`, `dissect`, `etree`, `symbfact`, `sprank`, `dmperm`, `spbandwidth`, `isSptriangular`, `equilibrate`, `spaugment`, `unmesh`, `sparseConnectedComponents`), direct sparse solvers (`SuperLU`, `splu`, `spilu`, `spsolve`, `spsolveTriangular`, `factorized`, `spnorm`, `sparseInv`, `sparseMatrixPower`, `sparseExpm`), matrix-free operators (`LinearOperator`, `aslinearoperator`, `LaplacianNd`), iterative Krylov / least-squares solvers (`bicg`, `bicgstabl`, `cgs`, `qmr`, `tfqmr`, `symmlq`, `lgmres`, `gcrotmk`, `pcg`, `lsqr`, `lsmr`), and sparse actions/eigensolvers (`onenormest`, `expmMultiply`, `funmMultiplyKrylov`, `lobpcg`, `eigsSparse`) (#1706).
- 9956377: Add the second part of the linear algebra parity work (#1704):
  
  - Exact and canonical forms: `HermiteReduce`, `HermiteDecomposition`, `SmithReduce`, `SmithDecomposition`, `PolynomialHermiteReduce`, `PolynomialHermiteDecomposition`, `PolynomialSmithReduce`, `PolynomialSmithDecomposition`, `PopovDecomposition`, `JordanReduce`, `FrobeniusReduce`, `FrobeniusDecomposition`, `RankDecomposition`, `RangeSpace`, `DrazinInverse`, `LDLDecomposition`, `PfaffianDet`, `EigenvalueDecomposition` and `OrderedSchurDecomposition`.
  - Banded, circulant and Toeplitz problems and orthogonal factors: `eigBanded`, `eigvalsBanded`, `eighTridiagonal`, `eigvalshTridiagonal`, `solvehBanded`, `solveCirculant`, `matmulToeplitz`, `pinvh`, `cossin`, `diagsvd`, `qrMultiply`, `orthogonalProcrustes` and `matrixBalance`.
  - Matrix functions: `coshm`, `sinhm`, `tanhm`, `tanm`, `expmFrechet` and `expmCond`.
  - Stacks of arrays: `matvec` (the flat form stays), `vecmat`, `vecdot`, `multiDot`, `tensorinv`, `tensorsolve`, `matrixTranspose`, `pagepinv`, `pagelsqminnorm`, and the offset and axes of `diagonal`.
  - Symbolic and structured arrays, cones, padding and lookups: `Vectors`, `Matrices`, `VectorSymbol`, `MatrixSymbol`, the four `Symbolic*Array` constructors, `Indexed`, `SymmetrizedArray`, `Symmetrize`, `TensorWedge`, `VectorGreater`, `VectorGreaterEqual`, `VectorLess`, `VectorLessEqual`, `PadLeft`, `PadRight`, `UnitVector`, `TargetStructure`, `Span`, `NonThreadable`, `vec` and `vhlookup`.
  - `NMaxValue` and `NArgMax`, the option `normalized` of `OrthogonalMatrixQ` and `UnitaryMatrixQ`, and the name `LinAlgError` for `NumericError`.

### Patch Changes

- Updated dependencies [3ba73ff]
- Updated dependencies [7e29a12]
- Updated dependencies [7e29a12]
- Updated dependencies [b6c1673]
- Updated dependencies [8086028]
- Updated dependencies [903097d]
- Updated dependencies [903097d]
- Updated dependencies [903097d]
- Updated dependencies [0e06193]
- Updated dependencies [9956377]
- Updated dependencies [829878a]
- Updated dependencies [23e73b6]
- Updated dependencies [9956377]
- Updated dependencies [a18eac6]
- Updated dependencies [3daae79]
- Updated dependencies [cd764a6]
- Updated dependencies [7655496]
- Updated dependencies [a18eac6]
- Updated dependencies [9956377]
- Updated dependencies [b6c1673]
- Updated dependencies [cf3396a]
- Updated dependencies [9956377]
- Updated dependencies [9956377]
  - @danielsimonjr/mathts-matrix@0.16.0
  - @danielsimonjr/mathts-core@0.33.0

## 0.3.4

### Patch Changes

- Updated dependencies [168eddb]
- Updated dependencies [c1d3ed6]
- Updated dependencies [525734a]
- Updated dependencies [be27f48]
- Updated dependencies [c67bc98]
- Updated dependencies [50d2ca4]
  - @danielsimonjr/mathts-matrix@0.15.0
  - @danielsimonjr/mathts-core@0.32.0

## 0.3.3

### Patch Changes

- Updated dependencies [1db8f5a]
- Updated dependencies [1620594]
- Updated dependencies [b5c3a08]
- Updated dependencies [98ee4a0]
- Updated dependencies [81a0d18]
- Updated dependencies [f712d08]
- Updated dependencies [0c31994]
- Updated dependencies [37dd8a8]
- Updated dependencies [2355d55]
- Updated dependencies [06c0267]
- Updated dependencies [8e10287]
- Updated dependencies [74b1ee6]
- Updated dependencies [41819c8]
- Updated dependencies [80b5234]
- Updated dependencies [c6d0432]
- Updated dependencies [7f076f4]
- Updated dependencies [06d6041]
- Updated dependencies [8720bd9]
- Updated dependencies [432a0b0]
- Updated dependencies [b03622e]
- Updated dependencies [c77aae6]
- Updated dependencies [faf8abb]
- Updated dependencies [01620eb]
- Updated dependencies [70fab7b]
- Updated dependencies [bfa8c78]
- Updated dependencies [c102550]
- Updated dependencies [2d841de]
- Updated dependencies [e6f5401]
- Updated dependencies [3f14de9]
- Updated dependencies [6aaf0dc]
- Updated dependencies [b425364]
- Updated dependencies [ff586ee]
- Updated dependencies [b03622e]
- Updated dependencies [59a9656]
- Updated dependencies [e01bb6f]
- Updated dependencies [81a0d18]
- Updated dependencies [957933f]
- Updated dependencies [2d841de]
- Updated dependencies [84a82cb]
- Updated dependencies [6321c2e]
  - @danielsimonjr/mathts-core@0.31.0
  - @danielsimonjr/mathts-matrix@0.14.0

## 0.3.2

### Patch Changes

- Updated dependencies [3b2ffe6]
- Updated dependencies [ba1fdea]
- Updated dependencies [33acba1]
- Updated dependencies [789a41a]
- Updated dependencies [aaa52d3]
- Updated dependencies [3b2ffe6]
- Updated dependencies [b866b34]
- Updated dependencies [789a41a]
- Updated dependencies [89f1ec7]
- Updated dependencies [aaa52d3]
- Updated dependencies [3b2ffe6]
- Updated dependencies [3b2ffe6]
- Updated dependencies [ba1fdea]
- Updated dependencies [b866b34]
- Updated dependencies [aaa52d3]
- Updated dependencies [89f1ec7]
- Updated dependencies [89f1ec7]
- Updated dependencies [8879eea]
- Updated dependencies [89f1ec7]
- Updated dependencies [a7c47d4]
- Updated dependencies [3b2ffe6]
- Updated dependencies [2df36db]
- Updated dependencies [aaa52d3]
- Updated dependencies [a7c47d4]
- Updated dependencies [ba1fdea]
- Updated dependencies [b866b34]
  - @danielsimonjr/mathts-core@0.30.0
  - @danielsimonjr/mathts-matrix@0.13.0

## 0.3.1

### Patch Changes

- 5ba5401: `eigs` lists one eigenvector for each independent direction of an eigenvalue (Fixes #926).
  
  - For `[[2,1,0],[0,2,0],[0,0,3]]`, `eigs` gave two parallel vectors for the eigenvalue 2. It now gives one, as its documentation says: an eigenvalue appears in `eigenvectors` as often as its geometric multiplicity. `values` still lists 2, 2, 3. `eigenvectors` is shorter than `values` for every defective input. A repeated eigenvalue that is not defective keeps all its vectors, and an input without a repeated eigenvalue keeps the same bits.
  - `eig` keeps one row of `vectors` for each eigenvalue, so its shape does not change. Each `repeatedEigenvalues` entry has a new field `indices`: the positions of its copies in `values`. The rows of a defective eigenvalue repeat a direction; the entry tells which rows.
- Updated dependencies [6b4e603]
- Updated dependencies [c5ea0d7]
- Updated dependencies [fe2cf32]
- Updated dependencies [b1977e7]
- Updated dependencies [db4818f]
- Updated dependencies [d297c16]
- Updated dependencies [fbc5277]
- Updated dependencies [4304ad1]
- Updated dependencies [1f8ff61]
- Updated dependencies [24e06d4]
- Updated dependencies [f7a4aa7]
- Updated dependencies [c4ddb8c]
- Updated dependencies [b473e94]
- Updated dependencies [1629b29]
- Updated dependencies [2771df1]
- Updated dependencies [d0a18ca]
- Updated dependencies [852f6e2]
- Updated dependencies [9a720bf]
- Updated dependencies [1906ed4]
- Updated dependencies [a5a8eff]
- Updated dependencies [5ba5401]
- Updated dependencies [aa18779]
- Updated dependencies [3929108]
- Updated dependencies [404e8a4]
- Updated dependencies [6bc82a2]
- Updated dependencies [db3f34f]
  - @danielsimonjr/mathts-matrix@0.12.0
  - @danielsimonjr/mathts-core@0.29.0

## 0.3.0

### Minor Changes

- 9188123: `@danielsimonjr/mathts-linalg` exports `DenseMatrix`. `lstsq(A, b)` is a new export of matrix, linalg and functions: the column-pivoted Householder QR least-squares solution of `A x ≈ b`. It accepts any shape and a vector or matrix `b`, and returns the minimum-norm solution for rank-deficient or wide input, as NumPy does. The rectangular `lsolve` error names `lstsq`.
- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.
- 9188123: `linsolve`, `lsolve` and `lu` / `luSolve` accept a `SparseMatrix` from `@danielsimonjr/mathts-matrix`. The sparse input is densified with `toDense()` before the solve; `usolve`, `lsolveAll` and `usolveAll` do the same. `densifyForSolver(input, { maxElements })` is the one helper behind them: it tests the input by shape, so it works with a second copy of the matrix package, and it throws a `RangeError` above `maxElements` (default 4096 x 4096). The shared decomposition input also accepts a `SparseMatrix`, so `qr`, `eig`, `svd` and `cholesky` densify it too. Previously these threw `Cannot read properties of undefined (reading 'length')`, `m.size is not a function` or a shape error.

### Patch Changes

- Updated dependencies [a66847e]
- Updated dependencies [e6a651b]
- Updated dependencies [9188123]
- Updated dependencies [2635bbb]
- Updated dependencies [aa76758]
- Updated dependencies [9188123]
- Updated dependencies [799b0fe]
- Updated dependencies [9188123]
- Updated dependencies [b95de8a]
- Updated dependencies [9188123]
  - @danielsimonjr/mathts-matrix@0.11.0
  - @danielsimonjr/mathts-core@0.28.0

## 0.2.6

### Patch Changes

- a07bf29: Packaging P2 (dogfood G29): ship LICENSE in tarballs, homepage/bugs links, `exports['./package.json']`, honest `sideEffects`, JS source maps from tsdown, and workerpool types that typecheck without `@types/node` (via updated `@danielsimonjr/workerpool` patch).
- Updated dependencies [ef236dc]
- Updated dependencies [adcebad]
- Updated dependencies [17f64da]
- Updated dependencies [b5f036d]
- Updated dependencies [43e2715]
- Updated dependencies [7247de3]
- Updated dependencies [e7939a7]
- Updated dependencies [72df4ec]
- Updated dependencies [a07bf29]
- Updated dependencies [93c6e56]
- Updated dependencies [ca97716]
  - @danielsimonjr/mathts-core@0.27.0
  - @danielsimonjr/mathts-matrix@0.10.1

## 0.2.5

### Patch Changes

- Updated dependencies [2f73d66]
  - @danielsimonjr/mathts-core@0.26.0
  - @danielsimonjr/mathts-matrix@0.10.0

## 0.2.4

### Patch Changes

- Updated dependencies [42f3c97]
  - @danielsimonjr/mathts-core@0.25.0
  - @danielsimonjr/mathts-matrix@0.9.4

## 0.2.3

### Patch Changes

- Updated dependencies [e7a003e]
  - @danielsimonjr/mathts-core@0.24.0
  - @danielsimonjr/mathts-matrix@0.9.3

## 0.2.2

### Patch Changes

- Updated dependencies [3628d5a]
  - @danielsimonjr/mathts-core@0.23.0
  - @danielsimonjr/mathts-matrix@0.9.2

## 0.2.1

### Patch Changes

- Updated dependencies [09b4dde]
- Updated dependencies [ac4212b]
- Updated dependencies [2a6c91d]
- Updated dependencies [0de3d7a]
- Updated dependencies [2fd73e8]
  - @danielsimonjr/mathts-core@0.22.0
  - @danielsimonjr/mathts-matrix@0.9.1

## 0.2.0

### Minor Changes

- 78f8a1c: Re-export `luSolve`, `qrPivoted`, `lq`, `rq`, `ql`, `condest` and `transposeNestedArray` from matrix, with the types `QRPivotedResult`, `LQResult`, `RQResult` and `QLResult`.

### Patch Changes

- Updated dependencies [78f8a1c]
- Updated dependencies [78f8a1c]
  - @danielsimonjr/mathts-core@0.21.1
  - @danielsimonjr/mathts-matrix@0.9.0

## 0.1.28

### Patch Changes

- Updated dependencies [3652c57]
  - @danielsimonjr/mathts-core@0.21.0
  - @danielsimonjr/mathts-matrix@0.8.1

## 0.1.27

### Patch Changes

- Updated dependencies [45d691e]
- Updated dependencies [cbabf22]
- Updated dependencies [c7ef24d]
- Updated dependencies [8ed70e9]
- Updated dependencies [156e4ea]
- Updated dependencies [9f5a065]
- Updated dependencies [83d8074]
- Updated dependencies [d7daec0]
- Updated dependencies [19c4ba7]
- Updated dependencies [11c4559]
- Updated dependencies [a6cf17a]
- Updated dependencies [2fd47ee]
- Updated dependencies [0400aa1]
- Updated dependencies [8b0192c]
- Updated dependencies [f5ffe00]
- Updated dependencies [9009676]
- Updated dependencies [bc74de0]
- Updated dependencies [0c02ffe]
- Updated dependencies [b1bdef8]
- Updated dependencies [b2a24a0]
- Updated dependencies [1f52df2]
- Updated dependencies [2fd47ee]
- Updated dependencies [67406a8]
- Updated dependencies [974167d]
- Updated dependencies [fc6c32b]
  - @danielsimonjr/mathts-matrix@0.8.0
  - @danielsimonjr/mathts-core@0.20.0

## 0.1.26

### Patch Changes

- Updated dependencies [61426de]
  - @danielsimonjr/mathts-core@0.19.0
  - @danielsimonjr/mathts-matrix@0.7.9

## 0.1.25

### Patch Changes

- Updated dependencies [15adc89]
  - @danielsimonjr/mathts-core@0.18.0
  - @danielsimonjr/mathts-matrix@0.7.8

## 0.1.24

### Patch Changes

- Updated dependencies [f31f5ee]
  - @danielsimonjr/mathts-core@0.17.0
  - @danielsimonjr/mathts-matrix@0.7.7

## 0.1.23

### Patch Changes

- Updated dependencies [5b7ca6d]
  - @danielsimonjr/mathts-core@0.16.0
  - @danielsimonjr/mathts-matrix@0.7.6

## 0.1.22

### Patch Changes

- a13ce7e: The published `.d.ts` files now carry explicit `.js` extensions on relative imports, so a consumer on `moduleResolution` `node16` or `nodenext` can use them.
  
  Declaration emit runs under `module`/`moduleResolution` `nodenext` (`tsconfig.dts.base.json`). `tsc` copies a relative specifier into the `.d.ts` verbatim and synthesises one for an inferred type, so the emit mode is what decides whether the extension is there. An extensionless relative import in `src` is now a build error instead of a silent consumer break. A NodeNext consumer type check of the packed tarballs reported 60 errors before this change (53 TS2834, 7 TS2709) and reports 0 after it.
  
  `@danielsimonjr/mathts-functions` also imports `Decimal` and `Complex` as named exports of `decimal.js` and `complex.js`. NodeNext resolves those two packages as CommonJS, where the default export is a namespace and not usable as a type (TS2709).
- Updated dependencies [a13ce7e]
  - @danielsimonjr/mathts-core@0.15.4
  - @danielsimonjr/mathts-matrix@0.7.4

## 0.1.21

### Patch Changes

- Updated dependencies [57c8ffd]
- Updated dependencies [57c8ffd]
  - @danielsimonjr/mathts-core@0.15.0
  - @danielsimonjr/mathts-matrix@0.7.2

## 0.1.19

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-matrix@0.7.0

## 0.1.18

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.13.0
  - @danielsimonjr/mathts-matrix@0.6.3

## 0.1.17

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.12.0
  - @danielsimonjr/mathts-matrix@0.6.2

## 0.1.16

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.11.0
  - @danielsimonjr/mathts-matrix@0.6.1

## 0.1.15

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-matrix@0.6.0

## 0.1.14

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-matrix@0.5.0

## 0.1.13

### Patch Changes

- Updated dependencies [000679d]
  - @danielsimonjr/mathts-core@0.10.0
  - @danielsimonjr/mathts-matrix@0.4.5

## 0.1.12

### Patch Changes

- Updated dependencies [397493e]
  - @danielsimonjr/mathts-core@0.9.0
  - @danielsimonjr/mathts-matrix@0.4.4

## 0.1.11

### Patch Changes

- Updated dependencies [a726fd7]
  - @danielsimonjr/mathts-core@0.8.0
  - @danielsimonjr/mathts-matrix@0.4.3

## 0.1.10

### Patch Changes

- Updated dependencies [b8bf018]
  - @danielsimonjr/mathts-core@0.7.0
  - @danielsimonjr/mathts-matrix@0.4.2

## 0.1.9

### Patch Changes

- Updated dependencies [abbe883]
  - @danielsimonjr/mathts-matrix@0.4.0

## 0.1.8

### Patch Changes

- Updated dependencies [b78b8bc]
- Updated dependencies [4b4ccd6]
  - @danielsimonjr/mathts-matrix@0.3.0

## 0.1.7

### Patch Changes

- Updated dependencies [cb4bebf]
- Updated dependencies [a5b5af6]
  - @danielsimonjr/mathts-core@0.6.0
  - @danielsimonjr/mathts-matrix@0.2.2

## 0.1.6

### Patch Changes

- Updated dependencies [779fcde]
- Updated dependencies [583817d]
- Updated dependencies [5f3b401]
  - @danielsimonjr/mathts-core@0.5.0
  - @danielsimonjr/mathts-matrix@0.2.0

## 0.1.5

### Patch Changes

- Updated dependencies [5611a77]
- Updated dependencies [25b80ed]
- Updated dependencies [d27e0a5]
- Updated dependencies [c041b4e]
- Updated dependencies [82bb0b1]
  - @danielsimonjr/mathts-core@0.4.0
  - @danielsimonjr/mathts-matrix@0.1.14

## 0.1.4

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.3.0
  - @danielsimonjr/mathts-matrix@0.1.12

## 0.1.3

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.2.0
  - @danielsimonjr/mathts-matrix@0.1.11

## 0.1.2

### Patch Changes

- Switch inter-package dependencies from exact pins to caret (`^`) ranges so compatible patch releases of MathTS packages propagate without a full-tree republish.

## 0.1.1

### Patch Changes

- Matched-set repin to `@danielsimonjr/mathts-core@0.1.4` (adds BigNumber `toBinary`/`toOctal`/`toHexadecimal`) and updated internal pins.

## 0.1.0

### Minor Changes

- Initial release. Exposes the MathTS linear-algebra decompositions as a focused package that re-exports eigen / SVD / QR / LU / Cholesky / Schur / pseudo-inverse and the matrix functions (expm/logm/sqrtm) -- with their result/option types -- from `@danielsimonjr/mathts-matrix` (pinned `0.1.4`). Not a copy.
