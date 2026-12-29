# @danielsimonjr/mathts-tensor

## 0.6.2

### Patch Changes

- db33d88: Speed up workbook previews and saves, expression evaluation, numeric kernels and WebAssembly operations. Preserve saved edits, dependency values and numeric behavior when reusing cached results.
- Updated dependencies [db33d88]
  - @danielsimonjr/mathts-core@0.33.4
  - @danielsimonjr/mathts-matrix@0.16.4

## 0.6.1

### Patch Changes

- 2a004fc: Bound concat, kron, and dense tensor constructors by the existing allocation cap.
- Updated dependencies [dc30724]
- Updated dependencies [ddceace]
- Updated dependencies [412a217]
- Updated dependencies [6818948]
- Updated dependencies [ebbc3bb]
- Updated dependencies [4eb63b5]
- Updated dependencies [f9c36c7]
- Updated dependencies [127063e]
- Updated dependencies [dc30724]
  - @danielsimonjr/mathts-matrix@0.16.1
  - @danielsimonjr/mathts-core@0.33.1

## 0.6.0

### Minor Changes

- 76f1abe: Add NumPy 2.5.5 ndarray getters and methods (`.T`, `.mT`, `all`, `any`, `argmax`, `argmin`, `argsort`, `sort`, `argpartition`, `partition`, `searchsorted`, `nonzero`, `clip`, `round`, `conj`, `conjugate`, `cumsum`, `cumprod`, `var`, `std`, `choose`, `compress`, `put`, `ravel`, `repeat`, `resize`, `squeeze`, `swapaxes`, `take`), full string-subscript `einsum` and `einsumPath` optimization, and Wolfram Language tensor symmetry and algebra primitives (`leviCivitaTensor`, `hodgeDual`, `arrayReduce`, `arrayDepth`, `inner`, `tensorDimensions`, `tensorRank`, `tensorTranspose`, `tensorContract`, `Symmetric`, `Antisymmetric`, `Hermitian`, `Antihermitian`, `ZeroSymmetric`, `tensorSymmetry`, `symmetrizedIndependentComponents`, `symmetrizedDependentComponents`, `symmetrizedArrayRules`, `symmetrizedReplacePart`, `tensorExpand`, `tensorReduce`, and symbolic `TensorExpr` builders/evaluator) (#1708).
- 3a30ee9: Add full NumPy 2.5.5 and MATLAB-aligned tensor dtype system (`bool`, `int8`..`int64`, `uint8`..`uint64`, `float16`, `float32`, `float64`, `complex64`, `complex128`, plus `single`, `double`, `intp`, `uintp`, `longdouble`, `clongdouble`), promotion/casting rules (`promoteTypes`, `resultType`, `canCast`, `commonType`), machine limits (`finfo`, `iinfo`, `eps`, `realmax`, `realmin`, `flintmax`, `intmax`, `intmin`), casting/division (`cast`, `typecast`, `idivide`), and predicates/structural helpers (`isinf`, `allfinite`, `anynan`, `isfloat`, `isinteger`, `isreal`, `isscalar`, `shape`, `ndim`), plus `Tensor.astype`, `Tensor.ndim`, `Tensor.size`, `Tensor.itemsize`, `Tensor.nbytes`, `Tensor.fromArray`, `Tensor.eye`, `Tensor.linspace`, `Tensor.get`/`set`/`item`/`toArray`/`toTypedArray`/`real`/`imag` (#1707).
- 8086028: Implement linear algebra options, batched/page operations, and missing decompositions parity part 1 (#1703): Cholesky/LU/QR/Schur/SVD/structured decompositions (`chol`, `cholFlag`, `choFactor`/`cho_factor`, `choSolve`/`cho_solve`, `choleskyBanded`/`cholesky_banded`, `choSolveBanded`/`cho_solve_banded`, `luFactor`/`lu_factor`, `planerot`, `qrUpdate`/`qrInsert`/`qrDelete` + aliases, `ordschur`, `ordqz`, `ordeig`, `rsf2csf`, `cdf2rdf`, `eigh`, `eigvalsh`, `svdvals`, `eigsK`, `gsvd`, `condeig`, `svdappend`, `svdsketch`, `balance`, `bunchKaufman`, `coreNilpotentDecomposition`, `clarksonWoodruffTransform`), extended options on `cholesky`, `qr`, `svd`, `cond`, `lstsq`, `eig`, `eigvals`, `schur`, `ldl`, `linsolve`, `funm`, `norm`, and `outer`, matrix utilities (`adjugate`, `minors`, `permanent`, `bandwidth`, `rcond`, `normest`, `vecnorm`, `expmv`, `lscov`, `decomposition`, `mpower`, `innerProduct`, `traceOffset`, `Band`, `CenterArray`, `ComponentExpand`), and MATLAB/NumPy/Wolfram page and batched linear algebra operations (`page*`, `*Batched`, `Array*`).

### Patch Changes

- f24baca: Lower eligible 2-operand `float64` `Tensor.einsum` contractions (string subscripts, transposed/batched/ellipsis/higher-rank patterns, pairwise multi-operand steps, and structured `EinsumSpec` / `tensordot` / `contract`) to `backendManager.multiply` (AssemblyScript WASM SIMD GEMM) at per-GEMM flops `M * K * N >= 13,824` when WASM is initialized and deterministic mode is off, keeping smaller, non-GEMM, non-`float64`, and deterministic contractions on pure TypeScript (Refs #1803 Wave 2.1).
- e38a8f7: Route contiguous `'float64'` `Tensor` elementwise unary operations (`abs`, `log10`, `log1p`, `sin`, `cos`, `atanh`, `log`, `sec`, and matching built-in `Math.*` callbacks in `Tensor.map`) through `@danielsimonjr/mathts-core/internal`'s measured `WASM_DISPATCH_POLICY` bands (`array_<op>_ptr`) when WASM is already loaded, with exact JS fallback for unloaded WASM, out-of-band sizes, deterministic mode, non-`'float64'` dtypes, and strided views (Refs #1803 Wave 1.1b).
- d496cf8: Update JSDoc on `tensorEigWasm` and `tensorSvdWasm` (emitted into `.d.ts`) to accurately describe them as async JS compatibility shims delegating to pure-JS `eig` / `svd` after removal of the slower AssemblyScript eig/svd kernels (#1803 Wave 0.5).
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

## 0.5.5

### Patch Changes

- Updated dependencies [168eddb]
- Updated dependencies [c1d3ed6]
- Updated dependencies [525734a]
- Updated dependencies [be27f48]
- Updated dependencies [c67bc98]
- Updated dependencies [50d2ca4]
  - @danielsimonjr/mathts-matrix@0.15.0
  - @danielsimonjr/mathts-core@0.32.0

## 0.5.4

### Patch Changes

- 8720bd9: Fix the four #2677 items: a direct `wasmBackend.multiply` uses the same flop gate as `BackendManager.multiply` (rows(A)·cols(A)·cols(B) against `backends.wasm.operationThresholds.multiply`); `BackendManager.selectBackend` returns JS until the WASM module (or GPU device) is ready, using a new `isReady()` on `MatrixBackend`; `matrixPinv` accepts the `DecompositionMatrixInput` types (`number[][]`, `SparseMatrix`, packed descriptors) like `lu`/`qr`; and `Tensor.transpose` returns a strided view that shares `buffer` and keeps permuted `axisLabels`.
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

## 0.5.3

### Patch Changes

- 7704089: Publish the source changes that were missing from the previous npm versions so that the runtime dependencies expose the contracts used by the functions bundle. Compute determinants, means, and covariances without premature overflow. Apply instance precision to BigNumber arithmetic, simplify exact radical identities before numerical approximation, and clarify errors for untracked autodiff operands.
- Updated dependencies [7704089]
  - @danielsimonjr/mathts-core@0.30.1
  - @danielsimonjr/mathts-matrix@0.13.1

## 0.5.2

### Patch Changes

- a5bc409: `Tensor.matmul` and `TapedTensor.matmul` follow the NumPy `matmul` rules. A rank-1 operand gets an added axis that the result drops (`ones(3).matmul(ones(3))` is a rank-0 tensor of value 3). The batch axes are right-aligned and broadcast, so `ones(4, 3, 5) @ ones(5, 2)` has shape `[4, 3, 2]` and `ones(1, 2, 2) @ ones(3, 2, 2)` has shape `[3, 2, 2]`. The gradient of a broadcast operand is the sum of the full-batch gradient over the repeated axes. `TapedTensor.matmul` of a batched left operand and a rank-2 right operand (`[...batch, m, k] @ [k, n]`) is one matrix product of the folded rows, so the right operand is not copied for each batch entry. (Refs #992)
- 789a41a: `expm` of a matrix returns a matrix of the same class and storage. Before, `expm(matrix(A))` returned a native `DenseMatrix` with no `size` method, and `expm(sparse(A))` returned an Array. Now a dense matrix gives a dense matrix, a sparse matrix gives a sparse matrix of its own kind, and an Array gives an Array. A matrix with one or three dimensions now throws the square error with its real size. A matrix that is not square throws a `RangeError` at every site, as in mathjs; before, the same rule threw a plain `Error` at some sites. Each message stays the same, except `eigsh`: an empty input throws `eigsh: dense matrix input must be non-empty`, and a ragged input throws `eigsh: dense matrix input must be square`. A `catch` of `Error` still catches the error. `pinv`, `re`, `im`, `arg` and `setDistinct` of a matrix give a matrix (they gave an Array); `pinv([])` is `[]`, and a 1-D matrix gives a 1-D result. (Refs #1264)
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

## 0.5.1

### Patch Changes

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

## 0.5.0

### Minor Changes

- ee3dff3: A binary `Tensor` op given a `TapedTensor` or `DualTensor` operand throws a `TypeError` that names the autograd op to use. Binary ops read a strided view operand by its logical values (#904).
- ee3dff3: `Tensor` accepts `Float32Array` data. The values are copied to a new `Float64Array` (#941).
- ee3dff3: Breaking for views: `Tensor.data` returns the logical values in row-major order. For a strided view (a `slice` with a step, an offset or a negative step) it is a dense copy. The raw parent storage is the new `buffer` field, read with `offset` and `strides`. Ops on a view read its logical values, `slice` keeps the label of an unchanged axis, and `TapedTensor.fromTensorAsInput` and `DualTensor.fromTensor` copy the logical values (#902).
- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.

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

## 0.4.0

### Minor Changes

- a75b3d0: **Breaking (runtime):** `new Tensor(shape, data)` now throws `TypeError` unless `data` is a `Float64Array` (no silent acceptance of `Float32Array`, plain arrays, or array-likes).
  
  **Added:** `Tensor.fromNested(nested)` infers rectangular shape when the shape argument is omitted.
  
  **Fixed:** `flip(t, axis)` accepts a single axis number like NumPy/PyTorch; `stack(tensors)` defaults `axis` to `0` like `np.stack`.

### Patch Changes

- 0c40e8e: Add tensor factories (`zeros`, `ones`, `full`, `arange`), `reshape(-1)` with contiguous views, `dtype: 'float64'`, batched `matmul`/`matMul` alias, in-place `add_`/`mul_`/`fill_`, `Tensor.slice` with negative step, and `cross`/`dot` for 3-vectors.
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

## Unreleased

### Minor Changes

- Add `zeros`, `ones`, `full`, `empty`, `arange` factories (`arange` length is NumPy `ceil((stop-start)/step)`; a zero step throws); `dtype` getter (`'float64'`); batched `matmul` / `matMul` sharing one GEMM; in-place `add_`, `mul_`, `fill_` on views with broadcast into `this`; `cross` / `dot` for rank-1 vectors; `Tensor.slice` with negative `step` and NumPy bound clipping; `reshape(-1)` and contiguous reshape views (G36).

## 0.3.5

### Patch Changes

- Updated dependencies [2f73d66]
  - @danielsimonjr/mathts-core@0.26.0
  - @danielsimonjr/mathts-matrix@0.10.0

## 0.3.4

### Patch Changes

- Updated dependencies [42f3c97]
  - @danielsimonjr/mathts-core@0.25.0
  - @danielsimonjr/mathts-matrix@0.9.4

## 0.3.3

### Patch Changes

- Updated dependencies [e7a003e]
  - @danielsimonjr/mathts-core@0.24.0
  - @danielsimonjr/mathts-matrix@0.9.3

## 0.3.2

### Patch Changes

- Updated dependencies [3628d5a]
  - @danielsimonjr/mathts-core@0.23.0
  - @danielsimonjr/mathts-matrix@0.9.2

## 0.3.1

### Patch Changes

- Updated dependencies [09b4dde]
- Updated dependencies [ac4212b]
- Updated dependencies [2a6c91d]
- Updated dependencies [0de3d7a]
- Updated dependencies [2fd73e8]
  - @danielsimonjr/mathts-core@0.22.0
  - @danielsimonjr/mathts-matrix@0.9.1

## 0.3.0

### Minor Changes

- 78f8a1c: Add `Tensor.div`, `neg`, `map` and `clone`. `scale` and same-shape element-wise ops keep `axisLabels`. `transpose` walks the output with an allocation-free odometer and throws unless `perm` is a true permutation. Reductions reject duplicate axes and precompute the output offsets. `einsum` validates operand and axis references (an operand axis referenced twice is rejected) and advances offsets incrementally. `fromDenseMatrix` and `toDenseMatrix` copy the flat buffer instead of round-tripping through nested arrays.

### Patch Changes

- Updated dependencies [78f8a1c]
- Updated dependencies [78f8a1c]
  - @danielsimonjr/mathts-core@0.21.1
  - @danielsimonjr/mathts-matrix@0.9.0

## 0.2.27

### Patch Changes

- Updated dependencies [3652c57]
  - @danielsimonjr/mathts-core@0.21.0
  - @danielsimonjr/mathts-matrix@0.8.1

## 0.2.26

### Patch Changes

- 19c4ba7: Export `mulberry32`, `boxMuller`, and `rowMajorStrides` from core; deduplicate tensor, functions, parallel, and worker copies.
- 3345ca5: Consolidate tensor max/min, axis label lookup, and shared eig/SVD row-axis reshape prep (clone batch G).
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

## 0.2.25

### Patch Changes

- Updated dependencies [61426de]
  - @danielsimonjr/mathts-core@0.19.0
  - @danielsimonjr/mathts-matrix@0.7.9

## 0.2.24

### Patch Changes

- Updated dependencies [15adc89]
  - @danielsimonjr/mathts-core@0.18.0
  - @danielsimonjr/mathts-matrix@0.7.8

## 0.2.23

### Patch Changes

- Updated dependencies [f31f5ee]
  - @danielsimonjr/mathts-core@0.17.0
  - @danielsimonjr/mathts-matrix@0.7.7

## 0.2.22

### Patch Changes

- Updated dependencies [5b7ca6d]
  - @danielsimonjr/mathts-core@0.16.0
  - @danielsimonjr/mathts-matrix@0.7.6

## 0.2.21

### Patch Changes

- a13ce7e: The published `.d.ts` files now carry explicit `.js` extensions on relative imports, so a consumer on `moduleResolution` `node16` or `nodenext` can use them.
  
  Declaration emit runs under `module`/`moduleResolution` `nodenext` (`tsconfig.dts.base.json`). `tsc` copies a relative specifier into the `.d.ts` verbatim and synthesises one for an inferred type, so the emit mode is what decides whether the extension is there. An extensionless relative import in `src` is now a build error instead of a silent consumer break. A NodeNext consumer type check of the packed tarballs reported 60 errors before this change (53 TS2834, 7 TS2709) and reports 0 after it.
  
  `@danielsimonjr/mathts-functions` also imports `Decimal` and `Complex` as named exports of `decimal.js` and `complex.js`. NodeNext resolves those two packages as CommonJS, where the default export is a namespace and not usable as a type (TS2709).
- Updated dependencies [a13ce7e]
  - @danielsimonjr/mathts-core@0.15.4
  - @danielsimonjr/mathts-matrix@0.7.4

## 0.2.20

### Patch Changes

- 57c8ffd: `tensorCholesky` errors now carry the original error as `cause`. The message is unchanged.
- Updated dependencies [57c8ffd]
- Updated dependencies [57c8ffd]
  - @danielsimonjr/mathts-core@0.15.0
  - @danielsimonjr/mathts-matrix@0.7.2

## 0.2.18

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-matrix@0.7.0

## 0.2.17

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.13.0
  - @danielsimonjr/mathts-matrix@0.6.3

## 0.2.16

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.12.0
  - @danielsimonjr/mathts-matrix@0.6.2

## 0.2.15

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.11.0
  - @danielsimonjr/mathts-matrix@0.6.1

## 0.2.14

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-matrix@0.6.0

## 0.2.13

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-matrix@0.5.0

## 0.2.12

### Patch Changes

- Updated dependencies [000679d]
  - @danielsimonjr/mathts-core@0.10.0
  - @danielsimonjr/mathts-matrix@0.4.5

## 0.2.11

### Patch Changes

- Updated dependencies [397493e]
  - @danielsimonjr/mathts-core@0.9.0
  - @danielsimonjr/mathts-matrix@0.4.4

## 0.2.10

### Patch Changes

- Updated dependencies [a726fd7]
  - @danielsimonjr/mathts-core@0.8.0
  - @danielsimonjr/mathts-matrix@0.4.3

## 0.2.9

### Patch Changes

- Updated dependencies [b8bf018]
  - @danielsimonjr/mathts-core@0.7.0
  - @danielsimonjr/mathts-matrix@0.4.2

## 0.2.8

### Patch Changes

- Updated dependencies [abbe883]
  - @danielsimonjr/mathts-matrix@0.4.0

## 0.2.7

### Patch Changes

- Updated dependencies [b78b8bc]
- Updated dependencies [4b4ccd6]
  - @danielsimonjr/mathts-matrix@0.3.0

## 0.2.6

### Patch Changes

- Updated dependencies [cb4bebf]
- Updated dependencies [a5b5af6]
  - @danielsimonjr/mathts-core@0.6.0
  - @danielsimonjr/mathts-matrix@0.2.2

## 0.2.5

### Patch Changes

- Updated dependencies [779fcde]
- Updated dependencies [583817d]
- Updated dependencies [5f3b401]
  - @danielsimonjr/mathts-core@0.5.0
  - @danielsimonjr/mathts-matrix@0.2.0

## 0.2.4

### Patch Changes

- Updated dependencies [5611a77]
- Updated dependencies [25b80ed]
- Updated dependencies [d27e0a5]
- Updated dependencies [c041b4e]
- Updated dependencies [82bb0b1]
  - @danielsimonjr/mathts-core@0.4.0
  - @danielsimonjr/mathts-matrix@0.1.14

## 0.2.3

### Patch Changes

- `Tensor.matMul` now delegates to matrix's SIMD-WASM matmul (via `backendManager.multiply`) instead of a naive JS triple loop — 3.6–6.8× faster at 128²–512², results identical.
- Updated dependencies
  - @danielsimonjr/mathts-matrix@0.1.13

## 0.2.2

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.3.0
  - @danielsimonjr/mathts-matrix@0.1.12

## 0.2.1

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.2.0
  - @danielsimonjr/mathts-matrix@0.1.11

## 0.2.0

### Minor Changes

- - **feat (GC8):** `tensorSvdWasm` / `tensorEigWasm` — async tensor decompositions
    routed through the AssemblyScript WASM kernels (same result as the sync variants,
    accelerated for large matricisations).

### Patch Changes

- @danielsimonjr/mathts-matrix@0.1.10

## 0.1.3

### Patch Changes

- Switch inter-package dependencies from exact pins to caret (`^`) ranges so compatible patch releases of MathTS packages propagate without a full-tree republish.

## 0.1.2

### Patch Changes

- Matched-set repin to `@danielsimonjr/mathts-core@0.1.4` (adds BigNumber `toBinary`/`toOctal`/`toHexadecimal`) and updated internal pins.

## [Unreleased]

### Fixed

- De-flaked `contraction-sequence` perf tests: replaced wall-clock `elapsed` bounds (which flaked under CI load, e.g. 31161ms vs a 25000ms cap) with the per-test timeout as the hang guard plus a deterministic greedy-vs-exact algorithm-equivalence check.

## 0.1.1

### Patch Changes

- Pin internal `@danielsimonjr/mathts-*` dependencies to exact versions instead of `*`, so a matched package set always installs together.
- Rebuilt against `@danielsimonjr/mathts-core@0.1.3`, which restores the missing `Unit` export.
