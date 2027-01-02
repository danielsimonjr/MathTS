# Sparse Linear Algebra Gap Analysis

This document measures MathTS sparse linear algebra coverage against reference solver libraries and project requirements.

## Scope

Compare MathTS against:

- **Intel MKL**: Pardiso, direct sparse solver interface, sparse BLAS, iterative solvers, and extended eigenvalue solver.
- **MUMPS** and the **Pardiso project**: direct sparse factorization, symmetric indefinite `LDL^T`, inertia, Schur complement, and symbolic/numeric reuse.
- **SuiteSparse** (CHOLMOD, UMFPACK, KLU, SPQR, AMD, COLAMD) and **ARPACK**: open reference capabilities for orderings, direct solvers, sparse QR, and sparse eigensolvers.
- **Downstream projects**: PhysJS (`docs/analysis/PARITY.md`), fourJS (`docs/analysis/PARITY.md`), and chrono-rs sparse solver needs.

Nothing is out of scope. Capabilities that rely on proprietary or native runtimes in reference libraries are mapped to open standards and counted in the percentages below.

## Method

Each row represents one user-visible capability.

- **`yes`**: Implemented and proven by a test that exercises the behavior. An export name, stub, alias, or throwing function is not `yes`.
- **`partial`**: Implemented for a subset of formats, types, or options, or lacks a test proving the full behavior, or densifies sparse inputs.
- **`no`**: Missing.

Formula:

```text
percentage = (yes + 0.5 * partial) / total
```

Counts and percentages are computed from the area tables below.

## Summary

| Area | Rows | Yes | Partial | No | Percentage |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1. Files (Matrix Market) | 5 | 0 | 0 | 5 | 0.0% |
| 2. Direct solvers | 13 | 2 | 6 | 5 | 38.5% |
| 3. Orderings | 5 | 2 | 3 | 0 | 70.0% |
| 4. Iterative solvers and preconditioners | 10 | 4 | 2 | 4 | 50.0% |
| 5. Least squares | 4 | 2 | 2 | 0 | 75.0% |
| 6. Eigenvalues | 5 | 2 | 2 | 1 | 60.0% |
| 7. Sparse products and formats | 4 | 4 | 0 | 0 | 100.0% |
| 8. Speed | 5 | 0 | 3 | 2 | 30.0% |
| **Total** | **51** | **16** | **18** | **17** | **49.0%** |

## 1. Files (Matrix Market)

| Capability | Status | Evidence (Source & Test) | What is missing | Priority |
| --- | --- | --- | --- | --- |
| Coordinate format read/write | no | In-memory COO only (`matrix/src/types/sparse-formats/formats.ts`, `matrix/tests/types/sparse-formats/sparse-formats-1706.test.ts`). | `.mtx` coordinate header, comment, dimension, and 1-based triplet parser and writer. | 1 |
| Array format read/write | no | Dense JSON/PRN helpers only (`matrix/src/types/DenseMatrix.ts`, `functions/src/support/delimited-text.ts`). | `.mtx` column-major array parser and writer. | 1 |
| Value types (`real`, `complex`, `integer`, `pattern`) | no | `SparseMatrix.fromJSON` rejects pattern matrices; native sparse types store `Float64Array` only. | Value-type dispatch for `real`, `complex`, `integer`, and `pattern` `.mtx` files. | 1 |
| Symmetry types (`general`, `symmetric`, `skew-symmetric`, `hermitian`) | no | Structural predicates only (`matrix/src/operations/special-matrices/matrix-predicates.ts`). | Header symmetry handling, lower-triangle expansion on read, and half-storage filtering on write. | 1 |
| Streaming large Matrix Market files | no | `readCsv`/`readPrn` buffer entire strings in memory. | Line/chunk streaming reader (`AsyncIterable` / Web `ReadableStream`) and streaming writer. | 2 |

## 2. Direct Solvers

| Capability | Status | Evidence (Source & Test) | What is missing | Priority |
| --- | --- | --- | --- | --- |
| Sparse LU with pivoting | yes | `matrix/src/operations/sparse-linalg/sparse-direct.ts` (`splu`, `spsolve`, `SuperLU`, `factorized`); `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | Complex values and rectangular sparse LU in `matrix`/`linalg`. | - |
| Sparse Cholesky (`LL^T`) | partial | `matrix/src/operations/sparse-linalg/sparse-ordering.ts` (`etree`, `symbfact`); `functions/src/algebra/sparse/csChol.ts` (`csChol`, untested and missing `csSchol`). | User-facing numeric sparse Cholesky factorization and solve without densifying; `csChol` tests and `csSchol`. | 1 |
| Sparse `LDL^T` for symmetric indefinite systems | no | Dense-only `bunchKaufman` (`matrix/src/operations/decompositions-1703/structured-decomps.ts`) and `ldl` (`functions/src/numeric/matrix-numerics/structured-solvers.ts`). | Sparse symbolic and numeric `LDL^T` with 1x1/2x2 pivoting. | 1 |
| Complex sparse linear systems | partial | `functions/src/algebra/decomposition/slu.ts` and `compat/src/linear-algebra/products.ts` (`compat/tests/linear-algebra/solvers-and-products/slu-oracle-2669.test.ts`). | Complex sparse storage and direct solvers (`splu`, `spsolve`, `spsolveTriangular`) in `matrix`/`linalg`. | 1 |
| Multiple right-hand sides | yes | `matrix/src/operations/sparse-linalg/sparse-direct.ts` (`SuperLU.solve`, `spsolve`, `spsolveTriangular`); `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | Multi-RHS support in `functions`/`compat` `lusolve`; blocked substitution. | - |
| Transposed / conjugate-transposed solve | partial | `SuperLU.solve(b, 'T' \| 'H')` and `factorized` in `matrix/src/operations/sparse-linalg/sparse-direct.ts`; `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts` (`'T'` only). | True conjugate-transpose `'H'` for complex sparse matrices; `trans` option on `spsolve`/`spsolveTriangular`; `'H'` test. | 2 |
| Symbolic/numeric factorization reuse (same sparsity pattern) | partial | `SuperLU`/`factorized` reuse one numeric factorization; `csSqr` and `csLu` are separate internally in `functions/src/algebra/sparse/`. | Public two-phase `analyzePattern` / `factorize` / `refactor` API for new numeric values with the same pattern. | 1 |
| Iterative refinement | no | None in sparse direct solvers. | Residual-correction loop with backward-error stopping criterion. | 2 |
| Condition number estimate | partial | `matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts` (`onenormest`); `condest`/`rcond` densify `SparseMatrix`. | Pure-sparse reciprocal condition estimator using sparse LU factors without densifying. | 2 |
| Inertia (positive/negative/zero pivot counts) | no | None. | Sparse symmetric `LDL^T` pivot sign counts `(n+, n-, n0)`. | 1 |
| Zero pivot handling / detection | partial | `sparseLuKernel` throws on `maxAbs === 0` (`matrix/src/operations/sparse-linalg/sparse-direct.ts`); `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | Optional diagonal shift / static pivoting and relative cancellation checks inside `splu`. | 2 |
| Schur complement | no | None (`matrixSchur` is eigenvalue Schur form). | Sparse Schur complement `D - C A^-1 B` and partial block elimination. | 2 |
| Supernodal / multifrontal factorization | no | `splu` and `csLu`/`csChol` use scalar column-by-column left-looking CSC loops. | Supernode amalgamation, dense panel updates, or multifrontal assembly tree kernels. | 3 |

## 3. Orderings

| Capability | Status | Evidence (Source & Test) | What is missing | Priority |
| --- | --- | --- | --- | --- |
| AMD (Approximate Minimum Degree) | partial | `functions/src/algebra/sparse/csAmd.ts` (`csAmd`); `matrix/src/operations/sparse-linalg/sparse-ordering.ts` (`symamd` uses exact MD). Tests: `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`, `functions/tests/algebra/decomposition/dogfood-1239-slu-order2.test.ts`. | True quotient-graph AMD in `matrix`/`linalg`, direct `csAmd` unit tests, and fill-reduction tests. | 2 |
| COLAMD (Column Approximate Minimum Degree) | partial | `matrix/src/operations/sparse-linalg/sparse-ordering.ts` (`colamd` forms `A^T A` explicitly and runs exact MD); `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | True COLAMD without forming `A^T A`, rectangular tests, and fill-reduction tests. | 2 |
| RCM (Reverse Cuthill-McKee) | yes | `matrix/src/operations/sparse-linalg/sparse-ordering.ts` (`symrcm`); `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | Optional `symmetricMode` parameter and disconnected/directed graph tests. | - |
| Nested dissection | partial | `matrix/src/operations/sparse-linalg/sparse-ordering.ts` (`dissect`, BFS level-set separator); `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | Tests proving separator fill reduction for `n > 8`; multilevel separator refinement. | 2 |
| BTF (Block Triangular Form) / Dulmage-Mendelsohn | yes | `matrix/src/operations/sparse-linalg/sparse-ordering.ts` (`dmperm`, `sprank`); `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | Standalone `btf` alias and combined multi-block coarse/fine boundary tests. | - |

## 4. Iterative Solvers and Preconditioners

| Capability | Status | Evidence (Source & Test) | What is missing | Priority |
| --- | --- | --- | --- | --- |
| CG (Conjugate Gradient) | yes | `matrix/src/operations/sparse-linalg/krylov-solvers.ts` (`pcg`); `functions/src/numeric/matrix-numerics/krylov.ts` (`cg`); `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`, `functions/tests/numeric/matrix-numerics/krylov.test.ts`. | Built-in sparse `'ic'` preconditioner option in `pcg`. | - |
| MINRES | yes | `functions/src/numeric/matrix-numerics/krylov.ts` (`minres`); `functions/tests/numeric/matrix-numerics/krylov.test.ts`, `functions/tests/numeric/matrix-numerics/krylov-matrices-1873.test.ts`. | Export from `matrix`/`linalg`; pure-sparse `'ilu'`/`'ic'` preconditioner wiring. | - |
| GMRES | yes | `functions/src/numeric/matrix-numerics/krylov.ts` (`gmres`); `matrix/src/operations/sparse-linalg/krylov-solvers.ts` (`lgmres`, `gcrotmk`); `functions/tests/numeric/matrix-numerics/krylov.test.ts`, `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | Standard `gmres` export in `matrix`/`linalg`; right-preconditioning option. | - |
| FGMRES (Flexible GMRES) | no | None (`lgmres` and `gcrotmk` exist, not `fgmres`). | `fgmres` solver supporting iteration-varying preconditioners. | 2 |
| BiCGSTAB | yes | `functions/src/numeric/matrix-numerics/krylov.ts` (`bicgstab`); `matrix/src/operations/sparse-linalg/krylov-solvers.ts` (`bicgstabl`); `functions/tests/numeric/matrix-numerics/krylov.test.ts`, `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | Standalone `bicgstab` export in `matrix`/`linalg`. | - |
| ILU(0) / ILUT (Incomplete LU with threshold) | partial | `matrix/src/operations/sparse-linalg/sparse-direct.ts` (`spilu`, pure-sparse ILUTP); `functions/src/numeric/matrix-numerics/krylov.ts` (`incompleteLU`, dense-only ILU(0)); `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`, `functions/tests/numeric/matrix-numerics/krylov-preconditioners.test.ts`. | Pure-sparse CSR/CSC ILU(0) and ILU(k) without densifying. | 2 |
| IC(0) / ICT (Incomplete Cholesky with threshold) | partial | `functions/src/numeric/matrix-numerics/krylov.ts` (`incompleteCholesky`, dense-only IC(0)); `functions/tests/numeric/matrix-numerics/krylov-preconditioners.test.ts`. | Pure-sparse CSR/CSC IC(0), threshold ICT, and `matrix`/`linalg` exports. | 2 |
| Block Jacobi preconditioner | no | Scalar diagonal `'jacobi'` only. | Diagonal block extraction, per-block factorization/solve, and solver integration. | 2 |
| SSOR preconditioner | no | None for sparse matrices. | Sparse forward/backward SSOR sweep preconditioner with relaxation factor `omega`. | 3 |
| AMG (Algebraic Multigrid) | no | Dense 2D geometric Poisson `multigrid` only (`functions/src/numeric/optimize/poisson-pde.ts`). | Graph coarsening, prolongation/restriction, Galerkin coarse operators, and V/W cycles. | 2 |

## 5. Least Squares

| Capability | Status | Evidence (Source & Test) | What is missing | Priority |
| --- | --- | --- | --- | --- |
| Sparse QR factorization | partial | Symbolic analysis only in `functions/src/algebra/sparse/csSqr.ts` (`csSqr`); `colamd`, `etree`, `symbfact` in `matrix/src/operations/sparse-linalg/sparse-ordering.ts`. | Numerical sparse Householder/Givens QR factorization and solve; tests for `csSqr(..., true)`. | 2 |
| LSQR | yes | `matrix/src/operations/sparse-linalg/krylov-solvers.ts` (`lsqr`); `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | Multi-RHS, built-in preconditioning, and standard-error variance output (`calc_var`). | - |
| LSMR | yes | `matrix/src/operations/sparse-linalg/krylov-solvers.ts` (`lsmr`); `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | Multi-RHS and built-in preconditioning options. | - |
| Rank decision / rank-revealing sparse least squares | partial | Structural rank `sprank`/`dmperm` in `matrix/src/operations/sparse-linalg/sparse-ordering.ts`; dense `qrPivoted`/`lstsq`. Tests: `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | Numerical rank estimation and rank-revealing sparse least squares without densifying. | 2 |

## 6. Eigenvalues

| Capability | Status | Evidence (Source & Test) | What is missing | Priority |
| --- | --- | --- | --- | --- |
| Symmetric sparse eigenvalue problems (Lanczos / LOBPCG) | yes | `functions/src/numeric/matrix-numerics/eigsh.ts` (`eigsh`); `matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts` (`lobpcg`); `functions/tests/numeric/matrix-numerics/eigsh.test.ts`, `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | `eigsh` export in `matrix`/`linalg`, implicit restart, and `'LA' \| 'SA' \| 'BE'` selection. | - |
| General / nonsymmetric sparse eigenvalue problems (Arnoldi) | yes | `matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts` (`eigsSparse`); `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | Implicitly restarted Arnoldi (IRAM) / Krylov-Schur and complex sparse matrix input. | - |
| Generalized sparse eigenvalue problems (`A x = lambda B x`) | partial | `lobpcg` supports SPD `B` (`matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts`, `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`). | Generalized `B`/`M` support in `eigsh`, `eigsSparse`, and `solvepdeeig` without densifying. | 1 |
| Shift-and-invert spectral transformation | partial | `eigsSparse` supports real `opts.sigma` (`matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts`, `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`). | Shift-invert in `eigsh`/`lobpcg`, generalized `(A - sigma B)^-1 B`, and complex shifts. | 1 |
| All eigenvalues in an interval (modal analysis / spectrum slicing) | no | Dense/banded only (`eigh`, `eigBanded`, `solvepdeeig` densifies `K` and `M`). | Sparse spectrum slicing via shifted `LDL^T` with inertia counts or contour integration. | 1 |

## 7. Sparse Products and Formats

| Capability | Status | Evidence (Source & Test) | What is missing | Priority |
| --- | --- | --- | --- | --- |
| SpMV (sparse matrix-vector multiply) | yes | `SparseMatrix.multiply` (`matrix/src/types/SparseMatrix.ts`), `.matvec`/`.rmatvec` on all 7 formats (`matrix/src/types/sparse-formats/formats.ts`), `LinearOperator`; `matrix/tests/types/sparse-formats/sparse-formats-1706.test.ts`. | Top-level `(SparseMatrix, Float64Array) -> Float64Array` export; direct `csrMatvecWasm` unit test. | - |
| SpGEMM (sparse matrix-matrix multiply) | yes | `SparseMatrix.multiplySparse` (`matrix/src/types/SparseMatrix.ts`), `cscProduct`/`sparseProduct` (`matrix/src/bridge/sparse-product.ts`); `matrix/tests/types/SparseMatrix-operations.test.ts`, `functions/tests/arithmetic/basic-ops/multiplication-division/sparse-product-1271.test.ts`. | Native `.multiply()` on non-CSR format classes; WASM/GPU/worker SpGEMM. | - |
| Sparse triangular solve (forward/backward substitution) | yes | `spsolveTriangular` and `SuperLU.solve` (`matrix/src/operations/sparse-linalg/sparse-direct.ts`), `csSpsolve` (`functions/src/algebra/sparse/csSpsolve.ts`); `matrix/tests/operations/sparse-linalg/sparse-parity-1706.test.ts`. | `trans` option on `spsolveTriangular`; native CSR path in `lsolve`/`usolve`. | - |
| Sparse formats and conversions | yes | `SparseMatrix`, `CsrMatrix`, `CscMatrix`, `CooMatrix`, `DokMatrix`, `LilMatrix`, `DiaMatrix`, `BsrMatrix`, `BridgeSparseMatrix` (`matrix/src/types/sparse-formats/formats.ts`); `matrix/tests/types/sparse-formats/sparse-formats-1706.test.ts`. | Complex/BigNumber/Fraction storage in the 7 SciPy-style format classes; direct non-CSR conversions. | - |

## 8. Speed

| Capability | Status | Evidence (Source & Test) | What is missing | Priority |
| --- | --- | --- | --- | --- |
| WebAssembly (AssemblyScript) with SIMD for sparse ops | partial | `assembly/src/ops/spmv.ts` (`csr_matvec_ptr`, `csr_pagerank_ptr`, `csr_eigenvector_centrality_ptr`); `functions/tests/wasm/wave3/wave3-kernels.test.ts`. | SIMD inside `csr_matvec_ptr`; WASM kernels for SpGEMM, triangular solve, and direct/iterative solvers. | 2 |
| WebAssembly with threads (`SharedArrayBuffer` / `Atomics`) for sparse ops | no | Feature detection only (`matrix/src/backends/wasm/detect.ts`); `parallel/` workers are dense-only. | AssemblyScript `threads` build, `Atomics`-synchronized kernels, and sparse WorkerPool ops. | 3 |
| WebGPU compute (WGSL) for sparse ops | no | Dense `f32` shaders only (`matrix/src/backends/gpu/shaders/*.wgsl`). | Sparse WGSL kernels (SpMV, SpGEMM, Krylov vector ops) and precision strategy. | 3 |
| Typed arrays without copies (zero-copy views) | partial | `SparseMatrix` retains passed typed arrays in constructor (`matrix/src/types/SparseMatrix.ts`), but `getCSR()` and `CscMatrix` constructor clone. | Zero-copy read-only CSR/CSC views and reference-identity tests. | 2 |
| Clear memory limit / budget enforcement for sparse ops | partial | `SPARSE_MATRIX_MAX_DIMENSION` (`matrix/src/types/sparse-formats/format-types.ts`), `MAX_CSR_SCRATCH_BYTES` (`matrix/src/backends/wasm/spmv-wasm.ts`); `matrix/tests/backends/wasm/wasm-memory-and-bounds.test.ts`. | Configurable `nnz`/byte budget on `SparseMatrix`, `multiplySparse`, and `splu`; scratch shrinking/eviction. | 2 |

## Open Standards in Place of Proprietary Technologies

| Technology | Open standard | Status | What is missing | Row |
| --- | --- | --- | --- | --- |
| Intel MKL Pardiso, MUMPS, native direct sparse solvers | MathTS sparse solvers + Matrix Market (`.mtx`) | partial | Matrix Market I/O, sparse `LDL^T`, numeric refactorization, complex sparse direct solvers, inertia, iterative refinement, Schur complement, supernodes. | Areas 1, 2 |
| CUDA / vendor GPU sparse solvers | WebGPU compute (WGSL), WebGL 2, WebAssembly SIMD and threads | no | Sparse WGSL compute kernels, WASM SIMD SpMV/SpGEMM, threaded WASM kernels. | Area 8 |
| MPI distributed sparse solvers | Web Workers with `SharedArrayBuffer`, WebSocket (RFC 6455), WebRTC data channels | no | Distributed sparse WorkerPool and message-passing solver layer. | Area 8 |
| Native C/Fortran solver bindings | WebAssembly (`mathts-as.wasm`) with typed-array interface | partial | Direct/iterative sparse solver kernels in AssemblyScript and zero-copy buffer passing. | Area 8 |

## Ranked Work List

1. **Matrix Market files** (Area 1): read and write coordinate and array formats; `real`, `complex`, `integer`, `pattern`; `general`, `symmetric`, `skew-symmetric`, `hermitian`; streaming.
2. **Sparse `LDL^T` for symmetric indefinite systems** (Area 2): 1x1/2x2 pivoting and inertia `(n+, n-, n0)` counts.
3. **New factorization with the same sparsity pattern** (Area 2): split `analyzePattern` / `factorize` / `refactor` API for `splu` and sparse `LDL^T`/`LL^T`.
4. **Complex sparse linear systems** (Area 2): complex sparse storage, direct solvers (`splu`, `spsolve`, `spsolveTriangular`), and conjugate-transpose `'H'`.
5. **Eigenvalues for modal analysis** (Area 6): sparse generalized `A x = lambda B x`, shift-and-invert in `eigsh`, and inertia-based interval spectrum slicing.
6. **Sparse Cholesky (`LL^T`)** (Area 2): numeric sparse Cholesky factorization and solve in `matrix`/`linalg`, plus `csSchol` and tests for `csChol`.
7. **Iterative refinement and pure-sparse condition estimate** (Area 2): residual correction and `rcond` without densifying.
8. **Pure-sparse ILU(0)/ILU(k) and IC(0)/ICT preconditioners** (Area 4): remove densification in `functions` and export in `matrix`/`linalg`.
9. **Sparse QR factorization and rank-revealing sparse least squares** (Area 5): numerical sparse QR and rank decision without densifying.
10. **FGMRES, Block Jacobi, and AMG preconditioners** (Area 4): flexible Krylov solver and block/multilevel preconditioners.
11. **True quotient-graph AMD/COLAMD and nested dissection tests/refinement** (Area 3): eliminate explicit `A^T A` formation in `colamd` and verify fill reduction.
12. **Zero-copy CSR/CSC views and sparse memory budgets** (Area 8): avoid cloning in `getCSR()`/`CscMatrix` and enforce `nnz`/byte caps.
13. **Schur complement and zero-pivot perturbation options** (Area 2): partial block elimination and optional static pivoting.
14. **WebAssembly SIMD/threads and WebGPU sparse kernels** (Area 8): sparse SpMV/SpGEMM acceleration once CPU baselines are complete.
15. **Supernodal/multifrontal direct factorization and SSOR** (Areas 2, 4): performance upgrades for large systems.

## Related Documents

- [Architecture Overview](../Architecture/OVERVIEW.md)
- [WASM Acceleration](../Architecture/WASM_ACCELERATION.md)
- [Six-System Parity Report (SciPy)](../reports/2026-11-25-six-system-parity/scipy.md)
- [Serialization](../core/serialization.md)

## What Was Not Checked

- Runtime benchmarks and throughput numbers on target CPU or GPU hardware were not run for this document.
- Real WebGPU hardware was not tested.
- Downstream sibling repositories were checked via their parity documentation only; their full source trees were not audited.
- `chrono-rs` has no `docs/analysis/GAP_ANALYSIS.md` on `main` or in open pull requests matching that search at the time of inspection.
