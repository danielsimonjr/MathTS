/**
 * Typed Matrix Operations
 *
 * Advanced matrix operations including characteristic polynomial,
 * row reduction (RREF), Cholesky decomposition, Hessenberg form,
 * matrix power/log, polar decomposition, and Jordan form.
 *
 * All functions operate on number[][] (nested arrays) for consistency
 * with the rest of the typed functions layer. SVD and eigendecomposition
 * are delegated to @danielsimonjr/mathts-matrix when needed.
 *
 * @packageDocumentation
 */

export { characteristicPolynomial, rowReduce, matrixRank } from './matrix-ops/polynomial-rank.js';
export {
  type CholeskyResult,
  type CholeskyUpperArrayResult,
  cholesky,
  type HessenbergResult,
  hessenbergForm,
  type PolarResult,
  polarDecomposition,
  type JordanResult,
  jordanForm,
} from './matrix-ops/decompositions.js';
export { matrixPower, matrixLog } from './matrix-ops/power-log.js';
export {
  pinv,
  cond,
  norm2,
  normFro,
  lowRankApprox,
  singularValues,
} from './matrix-ops/svd-derived.js';
export { matrixExpm, matrixLogm, matrixSqrtm } from './matrix-ops/matrix-functions.js';
