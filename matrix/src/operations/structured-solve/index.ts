/**
 * Banded, circulant and Toeplitz solvers, and orthogonal factors (#1704).
 *
 * @packageDocumentation
 */

export {
  eighTridiagonal,
  eigvalshTridiagonal,
  eigBanded,
  eigvalsBanded,
  pinvh,
} from './banded-eigen.js';
export type {
  EigenSelection,
  EighTridiagonalOptions,
  EigvalsBandedOptions,
  EigBandedOptions,
  TridiagonalEigenResult,
  BandedEigenResult,
  PinvhOptions,
  PinvhRankResult,
} from './banded-eigen.js';
export { solveCirculant, matmulToeplitz, solvehBanded } from './circulant-toeplitz.js';
export type {
  NestedScalars,
  NestedRealOrComplex,
  SolveCirculantOptions,
  SolvehBandedOptions,
} from './circulant-toeplitz.js';
export {
  cossin,
  diagsvd,
  orthogonalProcrustes,
  qrMultiply,
  matrixBalance,
} from './orthogonal-factors.js';
export type {
  CossinOptions,
  CossinResult,
  CossinSeparateResult,
  OrthogonalProcrustesResult,
  QrMultiplyOptions,
  QrMultiplyResult,
  MatrixBalanceOptions,
  MatrixBalanceResult,
  MatrixBalanceSeparateResult,
} from './orthogonal-factors.js';
