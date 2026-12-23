/**
 * Matrix Operations
 *
 * Exports all matrix decomposition and computation operations.
 */

// Eigenvalue decomposition
export {
  eig,
  eigvals,
  powerIteration,
  balanceForEig,
  type EigBalance,
  type EigResult,
  type EigOptions,
  type RepeatedEigenvalue,
} from './eigen/eig.js';

// Singular Value Decomposition
export {
  svd,
  singularValues,
  pinv,
  lowRankApprox,
  cond,
  norm2,
  normFro,
  type SVDResult,
  type SVDReturn,
  type SVDOptions,
  type CondNorm,
} from './svd/svd.js';

// WASM-accelerated eigendecomposition
export { eigWasm, eigvalsWasm, spectralRadiusWasm } from './eigen/eig-wasm.js';

// WASM-accelerated SVD
export { svdWasm } from './svd/svd-wasm.js';

// Moore-Penrose pseudoinverse (DenseMatrix primitive — Slice 4.2)
// Re-exported as `matrixPinv` to avoid collision with `pinv` from svd.js above.
export { pinv as matrixPinv, type PinvOptions } from './svd/pinv.js';

// QR decomposition (DenseMatrix primitive — Gram-Schmidt with re-orthogonalisation)
export {
  qr,
  type QRResult,
  type QRRResult,
  type QRRawResult,
  type QRMode,
  type QROptions,
} from './qr/qr.js';

// Linear least squares (column-pivoted Householder QR, minimum-norm for rank-deficient input)
export { lstsq, type LstsqOptions, type LstsqResult, type UnitLstsqResult } from './svd/lstsq.js';

// Densify a sparse matrix for the dense solvers, with one configurable size limit
export { densifyForSolver, DEFAULT_SOLVER_MAX_ELEMENTS, type DensifyOptions } from './densify.js';

// LU decomposition (DenseMatrix primitive — Doolittle with partial pivoting)
export { lu, luSolve, type LUResult } from './triangular/lu.js';

// Cholesky decomposition (DenseMatrix primitive — right-looking algorithm)
export {
  cholesky,
  type CholeskyOptions,
  type CholeskyModeOption,
  type CholeskyResult,
  type CholeskyUpperResult,
} from './triangular/cholesky.js';

// Matrix exponential (DenseMatrix primitive — Padé-13 scaling-and-squaring, Slice 5.9)
export { matrixExpm, type ExpmOptions } from './matrix-function/expm.js';

// Matrix logarithm (DenseMatrix primitive — inverse scaling-and-squaring, Slice 5.9a)
export { matrixLogm, type LogmOptions } from './matrix-function/logm.js';

// Matrix square root (DenseMatrix primitive — Schur-Björck-Hammarling, Slices 5.9a + 6.1)
export { matrixSqrtm, type SqrtmOptions } from './matrix-function/sqrtm.js';

// Schur decomposition primitive (Slice 6.1)
export {
  matrixSchur,
  type SchurResult,
  type ComplexSchurResult,
  type SchurOptions,
} from './eigen/schur.js';

// Rank-revealing column-pivoted QR (DenseMatrix primitive — Businger-Golub pivoting)
export { qrPivoted, type QRPivotedResult, type QRPivotedOptions } from './qr/qr-pivoted.js';

// QR-family decompositions (DenseMatrix primitives — reductions to qr())
export { lq, rq, ql, type LQResult, type RQResult, type QLResult } from './qr/qr-family.js';

// Condition-number estimate (DenseMatrix primitive — Hager/Higham 1-norm power iteration)
export { condest } from './triangular/condest.js';

// Dense nested-array helpers (shared by decompositions and @danielsimonjr/mathts-functions).
// `transpose` is published as `transposeNestedArray` because `transpose` is already
// the DenseMatrix typed function.
export { matMul, transpose as transposeNestedArray } from './common.js';

export {
  decompositionInputToDenseMatrix,
  decompositionInputToNestedArray,
  isPackedMatrixDescriptor,
  nestedMatrixShape,
  type DecompositionMatrixInput,
  type PackedMatrixDescriptor,
} from './as-packed.js';
export { readRightHandSide, type RightHandSide } from './right-hand-side.js';
export { implicitNumber, isTypedScalar } from './entry-rule.js';

// Sparse constructors, ordering, direct/iterative sparse solvers, and matrix-free operators (#1706)
export * from './sparse-linalg/index.js';

// Special matrix constructors, image kernels, and matrix structure predicates (#1705)
export * from './special-matrices/index.js';
// Linear algebra parity part 1: extended decompositions, updates, utilities & batched/page ops (#1703)
export * from './decompositions-1703/index.js';
export * from './batched-page/index.js';
// Linear algebra parity part 2: exact forms, structured solvers, stacked products & array objects (#1704)
export * from './exact-forms/index.js';
export * from './structured-solve/index.js';
export * from './array-structures/index.js';
export { coshm, sinhm, tanhm, tanm } from './matrix-function/hyperbolic.js';
export {
  expmCond,
  expmFrechet,
  type ExpmFrechetOptions,
  type ExpmFrechetResult,
} from './matrix-function/expm-frechet.js';
export { LinAlgError } from './linalg-error.js';
