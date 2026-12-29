# @danielsimonjr/mathts-arithmetic

## 0.4.2

### Patch Changes

- db33d88: Speed up workbook previews and saves, expression evaluation, numeric kernels and WebAssembly operations. Preserve saved edits, dependency values and numeric behavior when reusing cached results.
- Updated dependencies [db33d88]
  - @danielsimonjr/mathts-core@0.33.4
  - @danielsimonjr/mathts-matrix@0.16.4
  - @danielsimonjr/mathts-parallel@0.15.1

## 0.4.1

### Patch Changes

- Updated dependencies [cf88ea3]
  - @danielsimonjr/mathts-parallel@0.15.0
  - @danielsimonjr/mathts-matrix@0.16.3

## 0.4.0

### Minor Changes

- 8086028: Implement linear algebra options, batched/page operations, and missing decompositions parity part 1 (#1703): Cholesky/LU/QR/Schur/SVD/structured decompositions (`chol`, `cholFlag`, `choFactor`/`cho_factor`, `choSolve`/`cho_solve`, `choleskyBanded`/`cholesky_banded`, `choSolveBanded`/`cho_solve_banded`, `luFactor`/`lu_factor`, `planerot`, `qrUpdate`/`qrInsert`/`qrDelete` + aliases, `ordschur`, `ordqz`, `ordeig`, `rsf2csf`, `cdf2rdf`, `eigh`, `eigvalsh`, `svdvals`, `eigsK`, `gsvd`, `condeig`, `svdappend`, `svdsketch`, `balance`, `bunchKaufman`, `coreNilpotentDecomposition`, `clarksonWoodruffTransform`), extended options on `cholesky`, `qr`, `svd`, `cond`, `lstsq`, `eig`, `eigvals`, `schur`, `ldl`, `linsolve`, `funm`, `norm`, and `outer`, matrix utilities (`adjugate`, `minors`, `permanent`, `bandwidth`, `rcond`, `normest`, `vecnorm`, `expmv`, `lscov`, `decomposition`, `mpower`, `innerProduct`, `traceOffset`, `Band`, `CenterArray`, `ComponentExpand`), and MATLAB/NumPy/Wolfram page and batched linear algebra operations (`page*`, `*Batched`, `Array*`).
- 7e29a12: Complete elementwise NumPy, MATLAB, Mathcad, and Mathematica arithmetic ufuncs, float-bit helpers, step/half-even rounding, real-domain operations, bitwise/packing helpers, mathematical constants, symbolic infinity quantities, and coordinate/angle/triangle constructions (#1605).
- 7655496: Complete descriptive statistics parity batch 1/3 (`STAT-4-p1`, 90 rows across NumPy 2.5.5, SciPy 1.18.1, MATLAB, Mathcad, and Wolfram Language): fix `pchip` end-slope defect by delegating to the canonical three-point Fritsch-Carlson evaluator and add the unified `Interpolation` front door; extend `corr`, `cov`, `corrcoef`, `iqr`, `kurtosis`, `skewness`, `rankdata`, `zscore`, `quantileSeq`, `ecdf`, `entropy`, `histogram`, `trimmedMean`, `mad`, `mode`, `median`, `mean`, `std`, `variance`, `min`, and `max` with backward-compatible NumPy/SciPy/MATLAB options and strict unknown-option validation; and add `quantile`, `prctile`, `Quartiles`, `InterquartileRange`, `percentileofscore`, `median_abs_deviation`, `trimmean`, `boxcox`, `boxcox_llf`, `boxcox_normmax`, `boxcox_normplot`, `binned_statistic`, `binned_statistic_2d`, `binned_statistic_dd`, `hist`, `bounds`, `MinMax`, `maxWithIndex`, `minWithIndex`, `maxk`, `mink`, `rms`, `RootMeanSquare`, `rmse`, `mape`, `Counts`, `tabulate`, `crosstab`, `grpstats`, `Cumulant`, `BiweightLocation`, `BiweightMidvariance`, `bayes_mvs`, `AugmentedSymmetricPolynomial`, `boxplot`, `boxplotgraph`, `corrcov`, `cholcov`, `nearcorr`, `robustcov`, `partialcorr`, `partialcorri`, `xcorr`, `xcov`, `AbsoluteCorrelation`, `BlomqvistBeta`, `mldivide`, `mrdivide`, `fit`, `statsAbs`/`rvAbs`, `AlternativeHypothesis`, `ConfidenceLevel`, `ConfidenceTransform`, `BarlowProschanImportance`, `CentralFeature`, `SpatialMedian`, `MeanPointDensity`, `EmptySpaceF`, `BesagL`, `BinnedVariogramList`, `Dendrogram`, `ClusterDissimilarityFunction`, `ClusteringMeasurements`, `AnomalyDetection`, `ComponentMeasurements`, `kde`, `EventSeries`, `TimeSeries`, `TimeSeriesForecast`, `FindFormula`, `EditDistance`, `SequenceCount`, and `Association` (#1683).
- 9956377: Add the second part of the linear algebra parity work (#1704):
  
  - Exact and canonical forms: `HermiteReduce`, `HermiteDecomposition`, `SmithReduce`, `SmithDecomposition`, `PolynomialHermiteReduce`, `PolynomialHermiteDecomposition`, `PolynomialSmithReduce`, `PolynomialSmithDecomposition`, `PopovDecomposition`, `JordanReduce`, `FrobeniusReduce`, `FrobeniusDecomposition`, `RankDecomposition`, `RangeSpace`, `DrazinInverse`, `LDLDecomposition`, `PfaffianDet`, `EigenvalueDecomposition` and `OrderedSchurDecomposition`.
  - Banded, circulant and Toeplitz problems and orthogonal factors: `eigBanded`, `eigvalsBanded`, `eighTridiagonal`, `eigvalshTridiagonal`, `solvehBanded`, `solveCirculant`, `matmulToeplitz`, `pinvh`, `cossin`, `diagsvd`, `qrMultiply`, `orthogonalProcrustes` and `matrixBalance`.
  - Matrix functions: `coshm`, `sinhm`, `tanhm`, `tanm`, `expmFrechet` and `expmCond`.
  - Stacks of arrays: `matvec` (the flat form stays), `vecmat`, `vecdot`, `multiDot`, `tensorinv`, `tensorsolve`, `matrixTranspose`, `pagepinv`, `pagelsqminnorm`, and the offset and axes of `diagonal`.
  - Symbolic and structured arrays, cones, padding and lookups: `Vectors`, `Matrices`, `VectorSymbol`, `MatrixSymbol`, the four `Symbolic*Array` constructors, `Indexed`, `SymmetrizedArray`, `Symmetrize`, `TensorWedge`, `VectorGreater`, `VectorGreaterEqual`, `VectorLess`, `VectorLessEqual`, `PadLeft`, `PadRight`, `UnitVector`, `TargetStructure`, `Span`, `NonThreadable`, `vec` and `vhlookup`.
  - `NMaxValue` and `NArgMax`, the option `normalized` of `OrthogonalMatrixQ` and `UnitaryMatrixQ`, and the name `LinAlgError` for `NumericError`.
- b6c1673: Units in the fitting, interpolation, rounding and matrix routines (#1639): `polyFit`, `polyfit`, `linregress`, `leastSquares`, `lstsq`, `linsolve`, `curvefit`, `levenbergMarquardt`, the interpolation and spline functions, `round`/`floor`/`ceil`/`fix` with one argument, and `mod` convert the units of their arguments and return Units. A wrong dimension throws a `DimensionError`.
- 9956377: NumPy reductions along axes (#1609). `sum`, `prod`, `mean`, `median`, `max`, `min`, `std`, `variance`, `ptp` and the `nan*` reductions accept `axis`, `keepdims`, `where`, `initial`, `dtype` and `out` where NumPy does; `sum` also accepts the MATLAB flags `'omitnan'`, `'all'`, `'native'` and `'double'`. `cumsum` and `cumprod` accept `axis`, `dtype` and `includeInitial`, and `weightedMean` accepts `axis`, `keepdims` and `returned`. New functions: `argmax`, `argmin`, `nanargmax`, `nanargmin`, `countNonzero`, `nanmax`, `nanmin`, `nansum`, `nanprod`, `nancumsum`, `nancumprod`, `cumulativeSum`, `cumulativeProd`, `percentile`, `nanpercentile`, `nanquantile`, `amax` and `amin`.

### Patch Changes

- 91ea441: Route flat synchronous `matmul(a, aRows, aCols, b, bCols)` through the AssemblyScript WASM SIMD GEMM kernel at `aRows * aCols * bCols >= 13,824` flops when WASM is initialized (`backendManager.initialize()`), enabled, and deterministic mode is off, staying synchronous at every size and keeping sub-threshold or fallback calls on `matmulSequential` with zero wrapper allocations (Refs #1803 Wave 0.2).
- 9956377: Mathcad worksheets: `parse(text, { worksheet: true })`, `createWorksheet` and `worksheet()`, numeric and symbolic operators, feet-inch, DMS and clock formats, CSV/PRN text and tables with units. A unit name now wins over the scipy constant of the same name in `evaluate`, `5 min` and `1 degree` are units although functions have these names, `2 dBm` is a level of 2 dBm, and compat reads these names as mathjs does (#1711).
- Updated dependencies [3ba73ff]
- Updated dependencies [7e29a12]
- Updated dependencies [7e29a12]
- Updated dependencies [b6c1673]
- Updated dependencies [8086028]
- Updated dependencies [903097d]
- Updated dependencies [3daae79]
- Updated dependencies [903097d]
- Updated dependencies [903097d]
- Updated dependencies [0e06193]
- Updated dependencies [134ff20]
- Updated dependencies [a18eac6]
- Updated dependencies [9956377]
- Updated dependencies [829878a]
- Updated dependencies [23e73b6]
- Updated dependencies [9956377]
- Updated dependencies [a18eac6]
- Updated dependencies [3daae79]
- Updated dependencies [a18eac6]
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
  - @danielsimonjr/mathts-parallel@0.14.0

## 0.3.0

### Minor Changes

- be27f48: Breaking change (#2005). A matrix-package operand now gives a native numeric matrix instead of a boxed result in `concat`, `kron`, `gcd`, `nthRoot`, `lyap`, `sqrtm`, `sylvester` and `pow`. Matrix results of `corr` and `diff` also use native storage. Use dense `shape` or sparse `rows` and `cols` in place of `size()`. Use `toArray()` in place of boxed `valueOf()`. The boolean masks from `isPrime` and `equalText` stay boxed.

### Patch Changes

- 50d2ca4: Units fed to numeric routines (linearInterp, cubicSpline, romberg, quad, nintegrate, findRoot, curvefit, norm) now work with Unit inputs and return quantities with the right units, and log of a dimensioned Unit throws a clear DimensionError (#1603).
- Updated dependencies [168eddb]
- Updated dependencies [c1d3ed6]
- Updated dependencies [525734a]
- Updated dependencies [be27f48]
- Updated dependencies [c67bc98]
- Updated dependencies [c833fdf]
- Updated dependencies [50d2ca4]
  - @danielsimonjr/mathts-matrix@0.15.0
  - @danielsimonjr/mathts-core@0.32.0
  - @danielsimonjr/mathts-parallel@0.13.0

## 0.2.5

### Patch Changes

- 74b1ee6: Move typed arithmetic and its factories into the standalone package. Re-export the same operations from functions and share matrix solvers through the internal matrix entry. Keep statistics and relational factories in functions (#2757).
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
- Updated dependencies [0101773]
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
  - @danielsimonjr/mathts-parallel@0.12.3

## 0.2.4

### Patch Changes

- 7704089: Publish the source changes that were missing from the previous npm versions so that the runtime dependencies expose the contracts used by the functions bundle. Compute determinants, means, and covariances without premature overflow. Apply instance precision to BigNumber arithmetic, simplify exact radical identities before numerical approximation, and clarify errors for untracked autodiff operands.
- Updated dependencies [7704089]
  - @danielsimonjr/mathts-functions@0.89.1

## 0.2.3

### Patch Changes

- Updated dependencies [90ff360]
- Updated dependencies [576726b]
- Updated dependencies [04df2cc]
- Updated dependencies [576726b]
- Updated dependencies [884eada]
- Updated dependencies [576726b]
- Updated dependencies [576726b]
- Updated dependencies [0c124c0]
- Updated dependencies [576726b]
- Updated dependencies [67c9b6f]
- Updated dependencies [291a3e9]
- Updated dependencies [291a3e9]
- Updated dependencies [90ff360]
- Updated dependencies [576726b]
  - @danielsimonjr/mathts-functions@0.89.0

## 0.2.2

### Patch Changes

- Updated dependencies [8879eea]
- Updated dependencies [9cda207]
- Updated dependencies [a7c47d4]
- Updated dependencies [44d5dd0]
- Updated dependencies [b866b34]
- Updated dependencies [a5bc409]
- Updated dependencies [9cda207]
- Updated dependencies [9cda207]
- Updated dependencies [ba1fdea]
- Updated dependencies [2df36db]
- Updated dependencies [33acba1]
- Updated dependencies [c12439a]
- Updated dependencies [a5bc409]
- Updated dependencies [c12439a]
- Updated dependencies [789a41a]
- Updated dependencies [f4df499]
- Updated dependencies [2df36db]
- Updated dependencies [8879eea]
- Updated dependencies [3b2ffe6]
- Updated dependencies [33acba1]
- Updated dependencies [f4df499]
- Updated dependencies [b866b34]
- Updated dependencies [6c87a8b]
- Updated dependencies [44d5dd0]
- Updated dependencies [789a41a]
- Updated dependencies [44d5dd0]
- Updated dependencies [a50902c]
- Updated dependencies [789a41a]
- Updated dependencies [a50902c]
- Updated dependencies [a50902c]
- Updated dependencies [4966096]
- Updated dependencies [44d5dd0]
- Updated dependencies [8879eea]
- Updated dependencies [89f1ec7]
- Updated dependencies [c12439a]
- Updated dependencies [789a41a]
- Updated dependencies [aaa52d3]
- Updated dependencies [a7c47d4]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a50902c]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a50902c]
- Updated dependencies [3b2ffe6]
- Updated dependencies [8879eea]
- Updated dependencies [aaa52d3]
- Updated dependencies [4966096]
- Updated dependencies [44d5dd0]
- Updated dependencies [6c87a8b]
- Updated dependencies [a50902c]
- Updated dependencies [a50902c]
- Updated dependencies [a5bc409]
- Updated dependencies [9cda207]
- Updated dependencies [8879eea]
- Updated dependencies [a5bc409]
- Updated dependencies [2df36db]
- Updated dependencies [c12439a]
- Updated dependencies [c12439a]
- Updated dependencies [6c87a8b]
- Updated dependencies [44d5dd0]
- Updated dependencies [8879eea]
- Updated dependencies [a5bc409]
- Updated dependencies [ba1fdea]
- Updated dependencies [a5bc409]
- Updated dependencies [b866b34]
- Updated dependencies [6c87a8b]
- Updated dependencies [aaa52d3]
- Updated dependencies [b866b34]
- Updated dependencies [89f1ec7]
- Updated dependencies [33acba1]
- Updated dependencies [c12439a]
- Updated dependencies [8879eea]
- Updated dependencies [33acba1]
- Updated dependencies [89f1ec7]
- Updated dependencies [44d5dd0]
- Updated dependencies [a7c47d4]
- Updated dependencies [f4df499]
- Updated dependencies [3b2ffe6]
- Updated dependencies [2df36db]
- Updated dependencies [6c87a8b]
- Updated dependencies [c12439a]
- Updated dependencies [44d5dd0]
- Updated dependencies [2df36db]
- Updated dependencies [4966096]
- Updated dependencies [33acba1]
- Updated dependencies [b866b34]
  - @danielsimonjr/mathts-functions@0.88.0

## 0.2.1

### Patch Changes

- Updated dependencies [a0945d9]
- Updated dependencies [f97d51c]
- Updated dependencies [354d57b]
- Updated dependencies [c0222fa]
- Updated dependencies [5b09394]
- Updated dependencies [6b4e603]
- Updated dependencies [c5ea0d7]
- Updated dependencies [f1a4b33]
- Updated dependencies [b1977e7]
- Updated dependencies [e233385]
- Updated dependencies [03b5d7a]
- Updated dependencies [1dec729]
- Updated dependencies [d297c16]
- Updated dependencies [ab37729]
- Updated dependencies [52f96d8]
- Updated dependencies [fbc5277]
- Updated dependencies [f88c4bc]
- Updated dependencies [4c361f5]
- Updated dependencies [3f8840c]
- Updated dependencies [4304ad1]
- Updated dependencies [e6c3657]
- Updated dependencies [f0d9581]
- Updated dependencies [d9f3a33]
- Updated dependencies [cb23b66]
- Updated dependencies [0c85f33]
- Updated dependencies [01765bf]
- Updated dependencies [90a75f9]
- Updated dependencies [00c530e]
- Updated dependencies [0c85f33]
- Updated dependencies [9f8cbaf]
- Updated dependencies [5b284e3]
- Updated dependencies [d8b3c68]
- Updated dependencies [c4ddb8c]
- Updated dependencies [b473e94]
- Updated dependencies [1629b29]
- Updated dependencies [64c9721]
- Updated dependencies [680d90a]
- Updated dependencies [0e2cfea]
- Updated dependencies [67b7cbb]
- Updated dependencies [2771df1]
- Updated dependencies [7975f0b]
- Updated dependencies [b2a29c7]
- Updated dependencies [d0a18ca]
- Updated dependencies [00d8732]
- Updated dependencies [a41228f]
- Updated dependencies [852f6e2]
- Updated dependencies [4312c30]
- Updated dependencies [e08d7df]
- Updated dependencies [9a720bf]
- Updated dependencies [56e8b0f]
- Updated dependencies [1906ed4]
- Updated dependencies [ba3a7bb]
- Updated dependencies [a5a8eff]
- Updated dependencies [3e089aa]
- Updated dependencies [d21f9cc]
- Updated dependencies [3eadf13]
- Updated dependencies [8e50670]
- Updated dependencies [4467c8a]
- Updated dependencies [5ba5401]
- Updated dependencies [dd3cb3b]
- Updated dependencies [aa18779]
- Updated dependencies [a593d34]
- Updated dependencies [b799410]
- Updated dependencies [d05f7f4]
- Updated dependencies [4cb2099]
- Updated dependencies [64e1e93]
- Updated dependencies [404e8a4]
- Updated dependencies [073ec8b]
- Updated dependencies [2165c36]
- Updated dependencies [bf0c777]
- Updated dependencies [29cc252]
- Updated dependencies [0c767ba]
- Updated dependencies [d2b506e]
  - @danielsimonjr/mathts-functions@0.87.0

## 0.2.0

### Minor Changes

- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.

### Patch Changes

- Updated dependencies [59581d0]
- Updated dependencies [a66847e]
- Updated dependencies [9f2eefa]
- Updated dependencies [9188123]
- Updated dependencies [e422aa3]
- Updated dependencies [9f3f5d6]
- Updated dependencies [2635bbb]
- Updated dependencies [531b343]
- Updated dependencies [9188123]
- Updated dependencies [efa8b4f]
- Updated dependencies [69f09cc]
- Updated dependencies [ece9539]
- Updated dependencies [a1e3395]
- Updated dependencies [799b0fe]
- Updated dependencies [cee43ac]
- Updated dependencies [f89e84d]
- Updated dependencies [2635bbb]
- Updated dependencies [203ff66]
- Updated dependencies [b5e7dd8]
- Updated dependencies [b95de8a]
- Updated dependencies [9188123]
  - @danielsimonjr/mathts-functions@0.86.0

## 0.1.87

### Patch Changes

- a07bf29: Packaging P2 (dogfood G29): ship LICENSE in tarballs, homepage/bugs links, `exports['./package.json']`, honest `sideEffects`, JS source maps from tsdown, and workerpool types that typecheck without `@types/node` (via updated `@danielsimonjr/workerpool` patch).
- Updated dependencies [ef236dc]
- Updated dependencies [a85e335]
- Updated dependencies [adcebad]
- Updated dependencies [17f64da]
- Updated dependencies [e47134f]
- Updated dependencies [0421fec]
- Updated dependencies [b5f036d]
- Updated dependencies [e817055]
- Updated dependencies [43e2715]
- Updated dependencies [d3313ec]
- Updated dependencies [6c0194b]
- Updated dependencies [0badf5b]
- Updated dependencies [e51c0d5]
- Updated dependencies [7247de3]
- Updated dependencies [25f7ffa]
- Updated dependencies [5e692c5]
- Updated dependencies [c4daa21]
- Updated dependencies [a07bf29]
- Updated dependencies [93c6e56]
- Updated dependencies [064c834]
- Updated dependencies [39e08ef]
- Updated dependencies [ca97716]
- Updated dependencies [5a0b2e1]
  - @danielsimonjr/mathts-functions@0.85.0

## 0.1.86

### Patch Changes

- Updated dependencies [dca8981]
  - @danielsimonjr/mathts-functions@0.84.0

## 0.1.85

### Patch Changes

- Updated dependencies [52e586e]
- Updated dependencies [2f73d66]
- Updated dependencies [ff20f7c]
- Updated dependencies [be1a7de]
  - @danielsimonjr/mathts-functions@0.83.0

## 0.1.84

### Patch Changes

- Updated dependencies [7dbceb5]
  - @danielsimonjr/mathts-functions@0.82.0

## 0.1.83

### Patch Changes

- Updated dependencies [47dac0f]
- Updated dependencies [790360f]
  - @danielsimonjr/mathts-functions@0.81.0

## 0.1.82

### Patch Changes

- Updated dependencies [685a2b4]
  - @danielsimonjr/mathts-functions@0.80.0

## 0.1.81

### Patch Changes

- Updated dependencies [2c631ff]
  - @danielsimonjr/mathts-functions@0.79.0

## 0.1.80

### Patch Changes

- Updated dependencies [e898069]
  - @danielsimonjr/mathts-functions@0.78.0

## 0.1.79

### Patch Changes

- Updated dependencies [22cb17e]
  - @danielsimonjr/mathts-functions@0.77.0

## 0.1.78

### Patch Changes

- Updated dependencies [5fa92f7]
  - @danielsimonjr/mathts-functions@0.76.0

## 0.1.77

### Patch Changes

- Updated dependencies [c491a7e]
- Updated dependencies [c4ba088]
  - @danielsimonjr/mathts-functions@0.75.0

## 0.1.76

### Patch Changes

- Updated dependencies [05ef781]
- Updated dependencies [3e0e278]
- Updated dependencies [ed1ab85]
  - @danielsimonjr/mathts-functions@0.74.0

## 0.1.75

### Patch Changes

- Updated dependencies [6e3a978]
- Updated dependencies [2979fc5]
- Updated dependencies [e53b514]
- Updated dependencies [c042500]
  - @danielsimonjr/mathts-functions@0.73.0

## 0.1.74

### Patch Changes

- Updated dependencies [8a731dc]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [cb18d71]
- Updated dependencies [67e132f]
- Updated dependencies [1de5cfb]
- Updated dependencies [4245556]
- Updated dependencies [80433ef]
- Updated dependencies [d296f2b]
- Updated dependencies [9f8c4e7]
- Updated dependencies [f312049]
- Updated dependencies [ccb51a6]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [fa0d39c]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [3cb9f92]
  - @danielsimonjr/mathts-functions@0.72.0

## 0.1.73

### Patch Changes

- Updated dependencies [78f8a1c]
  - @danielsimonjr/mathts-functions@0.71.0

## 0.1.72

### Patch Changes

- 45d691e: Drop the unused `typed-function` dependency (upstream 4.x was never imported by these re-export packages).
- Updated dependencies [b1da434]
- Updated dependencies [fa4e463]
- Updated dependencies [c5e752a]
- Updated dependencies [5ec27a9]
- Updated dependencies [8ed70e9]
- Updated dependencies [8b5cac4]
- Updated dependencies [71f8c3c]
- Updated dependencies [c467f72]
- Updated dependencies [2761c87]
- Updated dependencies [1f0c509]
- Updated dependencies [0b085aa]
- Updated dependencies [1203b0f]
- Updated dependencies [ab33deb]
- Updated dependencies [e2be2c7]
- Updated dependencies [156e4ea]
- Updated dependencies [4f8bceb]
- Updated dependencies [a24444b]
- Updated dependencies [83d8074]
- Updated dependencies [c987ee5]
- Updated dependencies [ec7dcdb]
- Updated dependencies [e59fe83]
- Updated dependencies [c4f28d5]
- Updated dependencies [234726f]
- Updated dependencies [a01adf3]
- Updated dependencies [3f2d4e5]
- Updated dependencies [af7733a]
- Updated dependencies [19c4ba7]
- Updated dependencies [bcfcff4]
- Updated dependencies [3b240fb]
- Updated dependencies [58fdd7a]
- Updated dependencies [914b9b1]
- Updated dependencies [8e16768]
- Updated dependencies [61d46ad]
- Updated dependencies [9dc97c5]
- Updated dependencies [1806a0a]
- Updated dependencies [37c0fd4]
- Updated dependencies [55f6b3a]
- Updated dependencies [d8b1733]
- Updated dependencies [6e7532e]
- Updated dependencies [2fd47ee]
- Updated dependencies [c45524e]
- Updated dependencies [81b76ea]
- Updated dependencies [3400f59]
- Updated dependencies [bf374b0]
- Updated dependencies [18f655b]
- Updated dependencies [66d5896]
- Updated dependencies [ef55d67]
- Updated dependencies [5b9bf24]
- Updated dependencies [d305864]
- Updated dependencies [fbd543e]
- Updated dependencies [5dfc421]
- Updated dependencies [936f37e]
- Updated dependencies [e6fd1c2]
- Updated dependencies [9ee55f8]
- Updated dependencies [d18eed3]
- Updated dependencies [468a9d1]
- Updated dependencies [adfa43f]
- Updated dependencies [b802c14]
- Updated dependencies [5b79083]
- Updated dependencies [0902acd]
- Updated dependencies [2fd47ee]
- Updated dependencies [35ef447]
- Updated dependencies [01e3d57]
- Updated dependencies [5179cec]
- Updated dependencies [fc6c32b]
- Updated dependencies [2b8c5b9]
- Updated dependencies [b24e3ec]
- Updated dependencies [654984e]
- Updated dependencies [f915105]
- Updated dependencies [b540dfd]
- Updated dependencies [760114e]
  - @danielsimonjr/mathts-functions@0.70.0

## 0.1.71

### Patch Changes

- Updated dependencies [02984be]
  - @danielsimonjr/mathts-functions@0.69.0

## 0.1.70

### Patch Changes

- Updated dependencies [75416dc]
  - @danielsimonjr/mathts-functions@0.68.0

## 0.1.69

### Patch Changes

- Updated dependencies [c9229ac]
  - @danielsimonjr/mathts-functions@0.67.0

## 0.1.68

### Patch Changes

- Updated dependencies [4f6365f]
- Updated dependencies [dad40d9]
- Updated dependencies [07fd902]
- Updated dependencies [8b87618]
  - @danielsimonjr/mathts-functions@0.66.0

## 0.1.67

### Patch Changes

- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
  - @danielsimonjr/mathts-functions@0.65.0

## 0.1.66

### Patch Changes

- a13ce7e: The published `.d.ts` files now carry explicit `.js` extensions on relative imports, so a consumer on `moduleResolution` `node16` or `nodenext` can use them.
  
  Declaration emit runs under `module`/`moduleResolution` `nodenext` (`tsconfig.dts.base.json`). `tsc` copies a relative specifier into the `.d.ts` verbatim and synthesises one for an inferred type, so the emit mode is what decides whether the extension is there. An extensionless relative import in `src` is now a build error instead of a silent consumer break. A NodeNext consumer type check of the packed tarballs reported 60 errors before this change (53 TS2834, 7 TS2709) and reports 0 after it.
  
  `@danielsimonjr/mathts-functions` also imports `Decimal` and `Complex` as named exports of `decimal.js` and `complex.js`. NodeNext resolves those two packages as CommonJS, where the default export is a namespace and not usable as a type (TS2709).
- Updated dependencies [a13ce7e]
  - @danielsimonjr/mathts-functions@0.64.3

## 0.1.65

### Patch Changes

- Updated dependencies [8789126]
  - @danielsimonjr/mathts-functions@0.64.0

## 0.1.64

### Patch Changes

- Updated dependencies [0592f7b]
  - @danielsimonjr/mathts-functions@0.63.0

## 0.1.62

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.61.0

## 0.1.61

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.60.0

## 0.1.60

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.59.0

## 0.1.59

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.58.0

## 0.1.58

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.57.0

## 0.1.57

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.56.0

## 0.1.56

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.55.0

## 0.1.55

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.54.0

## 0.1.54

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.53.0

## 0.1.53

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.52.0

## 0.1.52

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.51.0

## 0.1.51

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.50.0

## 0.1.50

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.49.0

## 0.1.49

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.48.0

## 0.1.48

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.47.0

## 0.1.47

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.46.0

## 0.1.46

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.45.0

## 0.1.45

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.44.0

## 0.1.44

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.43.0

## 0.1.43

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.42.0

## 0.1.42

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.41.0

## 0.1.41

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.40.0

## 0.1.40

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.39.0

## 0.1.39

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.38.0

## 0.1.38

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.37.0

## 0.1.37

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.36.0

## 0.1.36

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.35.0

## 0.1.35

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.34.0

## 0.1.34

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.33.0

## 0.1.33

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.32.0

## 0.1.32

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.31.0

## 0.1.31

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.30.0

## 0.1.30

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.29.0

## 0.1.29

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.28.0

## 0.1.28

### Patch Changes

- Updated dependencies [1174c41]
  - @danielsimonjr/mathts-functions@0.27.0

## 0.1.27

### Patch Changes

- Updated dependencies [199da08]
  - @danielsimonjr/mathts-functions@0.26.0

## 0.1.26

### Patch Changes

- Updated dependencies [000679d]
  - @danielsimonjr/mathts-functions@0.25.0

## 0.1.25

### Patch Changes

- Updated dependencies [397493e]
  - @danielsimonjr/mathts-functions@0.24.0

## 0.1.24

### Patch Changes

- Updated dependencies [a726fd7]
  - @danielsimonjr/mathts-functions@0.23.0

## 0.1.23

### Patch Changes

- Updated dependencies [b8bf018]
  - @danielsimonjr/mathts-functions@0.22.0

## 0.1.22

### Patch Changes

- Updated dependencies [ea044c4]
  - @danielsimonjr/mathts-functions@0.21.0

## 0.1.21

### Patch Changes

- Updated dependencies [b7784ef]
  - @danielsimonjr/mathts-functions@0.20.0

## 0.1.20

### Patch Changes

- Updated dependencies [abbe883]
  - @danielsimonjr/mathts-functions@0.19.0

## 0.1.19

### Patch Changes

- Updated dependencies [7c53d7f]
  - @danielsimonjr/mathts-functions@0.18.0

## 0.1.18

### Patch Changes

- Updated dependencies [2353e0a]
- Updated dependencies [908f19b]
  - @danielsimonjr/mathts-functions@0.17.0

## 0.1.17

### Patch Changes

- Updated dependencies [557e27f]
  - @danielsimonjr/mathts-functions@0.16.0

## 0.1.16

### Patch Changes

- Updated dependencies [86f786e]
  - @danielsimonjr/mathts-functions@0.15.0

## 0.1.15

### Patch Changes

- Updated dependencies [1df691c]
- Updated dependencies [f2211c8]
  - @danielsimonjr/mathts-functions@0.14.0

## 0.1.14

### Patch Changes

- Updated dependencies [598e72d]
- Updated dependencies [ce8f929]
  - @danielsimonjr/mathts-functions@0.13.0

## 0.1.13

### Patch Changes

- Updated dependencies [779fcde]
- Updated dependencies [5f3b401]
  - @danielsimonjr/mathts-functions@0.12.0

## 0.1.12

### Patch Changes

- Updated dependencies [dc14440]
- Updated dependencies [18871e1]
  - @danielsimonjr/mathts-functions@0.11.0

## 0.1.11

### Patch Changes

- Updated dependencies [dfb1b25]
- Updated dependencies [23642f2]
  - @danielsimonjr/mathts-functions@0.10.0

## 0.1.10

### Patch Changes

- Updated dependencies [c041b4e]
- Updated dependencies [82bb0b1]
  - @danielsimonjr/mathts-functions@0.9.0

## 0.1.9

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.8.0

## 0.1.8

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.7.0

## 0.1.7

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.6.0

## 0.1.6

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.5.0

## 0.1.5

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.4.0

## 0.1.4

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.3.0

## 0.1.3

### Patch Changes

- Switch inter-package dependencies from exact pins to caret (`^`) ranges so compatible patch releases of MathTS packages propagate without a full-tree republish.

## 0.1.2

### Patch Changes

- Matched-set repin to `@danielsimonjr/mathts-core@0.1.4` (adds BigNumber `toBinary`/`toOctal`/`toHexadecimal`) and updated internal pins.

## 0.1.1

### Patch Changes

- Re-pin `@danielsimonjr/mathts-functions` to `0.2.5` (special-function fixes) for the matched set.

## 0.1.0

### Minor Changes

- Initial release. Exposes the MathTS arithmetic functions as a focused package that re-exports the 46 `arithmetic` typed-function operations from `@danielsimonjr/mathts-functions` (pinned `0.2.4`). Not a copy.
