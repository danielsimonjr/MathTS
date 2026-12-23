/**
 * MATLAB & Mathematica matrix structure predicates (#1705):
 *
 * MATLAB (6): `issymmetric`, `ishermitian`, `isdiag`, `istril`, `istriu`, `isbanded`.
 * Mathematica (17): `SquareMatrixQ`, `VectorQ`, `SymmetricMatrixQ`,
 * `AntisymmetricMatrixQ`, `HermitianMatrixQ`, `AntihermitianMatrixQ`,
 * `DiagonalMatrixQ`, `LowerTriangularMatrixQ`, `UpperTriangularMatrixQ`,
 * `OrthogonalMatrixQ`, `NormalMatrixQ`, `PositiveDefiniteMatrixQ`,
 * `PositiveSemidefiniteMatrixQ`, `NegativeDefiniteMatrixQ`,
 * `NegativeSemidefiniteMatrixQ`, `IndefiniteMatrixQ`, `DiagonalizableMatrixQ`.
 *
 * @packageDocumentation
 */

import { isDenseMatrix } from '../../types/DenseMatrix.js';
import { isSparseMatrix } from '../../types/SparseMatrix.js';
import { isPackedMatrixDescriptor } from '../as-packed.js';
import { eig, eigvals } from '../eigen/eig.js';
import { singularValues } from '../svd/svd.js';
import {
  assertFiniteInt,
  requireNonNegInt,
  assertMatrixTolerance,
  hasNaNMatrix,
  isAllFiniteMatrix,
  isBoxedMatrixLike,
  parseMatrix,
  type ComplexOrRealMatrixInput,
  type ParsedMatrix,
  typeNameOf,
  zeros2D,
} from './matrix-input.js';

/** Skew flag accepted by {@link issymmetric} and {@link ishermitian}. */
export type SkewFlag = 'nonskew' | 'skew';

/** Options for diagonal/triangular Mathematica predicates with optional diagonal offset `k`. */
export interface TriangularPredicateOptions {
  /** Numerical tolerance (default `1e-12 * max(1, ||A||_max)`). */
  tol?: number;
  /** Diagonal offset `k` (`0` = main diagonal). */
  k?: number;
}

/** Default relative tolerance for floating-point Mathematica `*Q` predicates. */
const DEFAULT_Q_TOL = 1e-12;

/** Maximum entry magnitude `max_{i,j} |A[i][j]|` of a parsed matrix. */
function maxEntryAbs(M: ParsedMatrix): number {
  let maxVal = 0;
  for (let i = 0; i < M.rows; i++) {
    const reRow = M.re[i];
    const imRow = M.im ? M.im[i] : null;
    for (let j = 0; j < M.cols; j++) {
      const mag = imRow !== null ? Math.hypot(reRow[j], imRow[j]) : Math.abs(reRow[j]);
      if (mag > maxVal) maxVal = mag;
    }
  }
  return maxVal;
}

/** Resolve tolerance for a `*Q` predicate (exact user `tol` if provided, else scaled default). */
function resolveQTol(fn: string, tol: unknown, scale: number): number {
  if (tol === undefined) {
    return DEFAULT_Q_TOL * Math.max(1, scale);
  }
  return assertMatrixTolerance(fn, tol, DEFAULT_Q_TOL);
}

/** Parse `(skewOrTol?, tol?)` for MATLAB `issymmetric` / `ishermitian`. */
function parseSkewAndTol(
  fn: string,
  skewOrTol: unknown,
  tolArg: unknown
): { skew: boolean; tol: number } {
  if (skewOrTol === undefined) {
    return { skew: false, tol: assertMatrixTolerance(fn, tolArg, 0) };
  }
  if (typeof skewOrTol === 'number') {
    if (tolArg !== undefined) {
      throw new TypeError(`${fn}: unexpected third argument when second argument is numeric tol`);
    }
    return { skew: false, tol: assertMatrixTolerance(fn, skewOrTol, 0) };
  }
  if (typeof skewOrTol === 'string') {
    if (skewOrTol !== 'nonskew' && skewOrTol !== 'skew') {
      throw new RangeError(`${fn}: skew flag must be 'nonskew' or 'skew', got '${skewOrTol}'`);
    }
    return { skew: skewOrTol === 'skew', tol: assertMatrixTolerance(fn, tolArg, 0) };
  }
  throw new TypeError(
    `${fn}: second argument must be 'nonskew', 'skew', or a numeric tol, got ${typeNameOf(skewOrTol)}`
  );
}

/** Parse `(tolOrOpts?)` for `DiagonalMatrixQ` / `LowerTriangularMatrixQ` / `UpperTriangularMatrixQ`. */
function parseTriangularArgs(
  fn: string,
  tolOrOpts: unknown,
  scale: number
): { tol: number; k: number } {
  if (tolOrOpts === undefined) {
    return { tol: DEFAULT_Q_TOL * Math.max(1, scale), k: 0 };
  }
  if (typeof tolOrOpts === 'number') {
    return { tol: assertMatrixTolerance(fn, tolOrOpts, DEFAULT_Q_TOL), k: 0 };
  }
  if (typeof tolOrOpts === 'object' && tolOrOpts !== null && !Array.isArray(tolOrOpts)) {
    const opts = tolOrOpts as { tol?: unknown; k?: unknown };
    const tol = resolveQTol(fn, opts.tol, scale);
    const k = opts.k === undefined ? 0 : assertFiniteInt(fn, 'k', opts.k);
    return { tol, k };
  }
  throw new TypeError(
    `${fn}: second argument must be a numeric tol or { tol?, k? }, got ${typeNameOf(tolOrOpts)}`
  );
}

/** Check `|A[i][j] - s * A[j][i]| <= tol` (transpose) or `|A[i][j] - s * conj(A[j][i])| <= tol` (Hermitian). */
function checkSymmetryCore(
  M: ParsedMatrix,
  sign: 1 | -1,
  conjugate: boolean,
  tol: number
): boolean {
  if (M.rows !== M.cols) return false;
  if (hasNaNMatrix(M)) return false;
  const n = M.rows;
  if (n === 0) return true;

  const { re, im } = M;
  for (let i = 0; i < n; i++) {
    // Diagonal check
    const dr0 = re[i][i];
    const di0 = im ? im[i][i] : 0;
    if (sign === 1 && conjugate) {
      // Hermitian: Im(A[i][i]) == 0
      if (tol === 0) {
        if (di0 !== 0) return false;
      } else if (Math.abs(di0) > tol) {
        return false;
      }
    } else if (sign === -1 && !conjugate) {
      // Skew-symmetric: A[i][i] == 0
      if (tol === 0) {
        if (dr0 !== 0 || di0 !== 0) return false;
      } else if (Math.hypot(dr0, di0) > tol) {
        return false;
      }
    } else if (sign === -1 && conjugate) {
      // Skew-Hermitian: Re(A[i][i]) == 0
      if (tol === 0) {
        if (dr0 !== 0) return false;
      } else if (Math.abs(dr0) > tol) {
        return false;
      }
    }

    // Off-diagonal check
    for (let j = i + 1; j < n; j++) {
      const aRe = re[i][j];
      const bRe = re[j][i];
      const aIm = im ? im[i][j] : 0;
      const bIm = im ? im[j][i] : 0;
      const targetRe = sign * bRe;
      const targetIm = (conjugate ? -sign : sign) * bIm;
      if (tol === 0) {
        if (aRe !== targetRe || aIm !== targetIm) return false;
      } else {
        const diffRe = aRe - targetRe;
        const diffIm = aIm - targetIm;
        if (!Number.isFinite(diffRe) || !Number.isFinite(diffIm)) {
          if (aRe !== targetRe || aIm !== targetIm) return false;
        } else if (Math.hypot(diffRe, diffIm) > tol) {
          return false;
        }
      }
    }
  }
  return true;
}

/** Check whether all entries outside the band `[i - j <= lower && j - i <= upper]` are `<= tol`. */
function checkBandedCore(M: ParsedMatrix, lower: number, upper: number, tol: number): boolean {
  if (hasNaNMatrix(M)) return false;
  const { rows, cols, re, im } = M;
  for (let i = 0; i < rows; i++) {
    const reRow = re[i];
    const imRow = im ? im[i] : null;
    for (let j = 0; j < cols; j++) {
      if (i - j > lower || j - i > upper) {
        const r = reRow[j];
        const v = imRow !== null ? imRow[j] : 0;
        if (tol === 0) {
          if (r !== 0 || v !== 0) return false;
        } else if (Math.hypot(r, v) > tol) {
          return false;
        }
      }
    }
  }
  return true;
}

// =============================================================================
// MATLAB Structure Predicates (6)
// =============================================================================

/**
 * Determine whether matrix `A` is symmetric (`A = Aᵀ`) or skew-symmetric (`A = -Aᵀ`),
 * matching MATLAB `issymmetric(A, skewOption)`.
 *
 * Uses exact comparison (`tol = 0`) by default; pass a numeric tolerance to allow
 * floating-point rounding.
 *
 * @param A - Matrix input (nested array, `DenseMatrix`, `SparseMatrix`, or boxed `Matrix`).
 * @param skewOrTol - Optional `'nonskew'` (default), `'skew'`, or numeric tolerance.
 * @param tol - Optional non-negative numeric tolerance when the second argument is a skew flag.
 * @returns `true` if `A` satisfies the symmetry condition, `false` otherwise.
 */
export function issymmetric(
  A: ComplexOrRealMatrixInput,
  skewOrTol?: SkewFlag | number,
  tol?: number
): boolean {
  const M = parseMatrix('issymmetric', A);
  const { skew, tol: effTol } = parseSkewAndTol('issymmetric', skewOrTol, tol);
  return checkSymmetryCore(M, skew ? -1 : 1, false, effTol);
}

/**
 * Determine whether matrix `A` is Hermitian (`A = Aᴴ`) or skew-Hermitian (`A = -Aᴴ`),
 * matching MATLAB `ishermitian(A, skewOption)`.
 *
 * Uses exact comparison (`tol = 0`) by default; pass a numeric tolerance to allow
 * floating-point rounding.
 *
 * @param A - Real or complex matrix input.
 * @param skewOrTol - Optional `'nonskew'` (default), `'skew'`, or numeric tolerance.
 * @param tol - Optional non-negative numeric tolerance when the second argument is a skew flag.
 * @returns `true` if `A` satisfies the Hermitian condition, `false` otherwise.
 */
export function ishermitian(
  A: ComplexOrRealMatrixInput,
  skewOrTol?: SkewFlag | number,
  tol?: number
): boolean {
  const M = parseMatrix('ishermitian', A);
  const { skew, tol: effTol } = parseSkewAndTol('ishermitian', skewOrTol, tol);
  return checkSymmetryCore(M, skew ? -1 : 1, true, effTol);
}

/**
 * Determine whether matrix `A` is diagonal (all off-diagonal entries are zero within `tol`),
 * matching MATLAB `isdiag(A)`. Supports rectangular matrices.
 *
 * @param A - Real or complex matrix input.
 * @param tol - Optional non-negative tolerance (default `0`).
 * @returns `true` if all entries with `i !== j` have magnitude `<= tol`.
 */
export function isdiag(A: ComplexOrRealMatrixInput, tol: number = 0): boolean {
  const M = parseMatrix('isdiag', A);
  const effTol = assertMatrixTolerance('isdiag', tol, 0);
  return checkBandedCore(M, 0, 0, effTol);
}

/**
 * Determine whether matrix `A` is lower triangular (all entries above the main diagonal
 * are zero within `tol`), matching MATLAB `istril(A)`. Supports rectangular matrices.
 *
 * @param A - Real or complex matrix input.
 * @param tol - Optional non-negative tolerance (default `0`).
 * @returns `true` if all entries with `j > i` have magnitude `<= tol`.
 */
export function istril(A: ComplexOrRealMatrixInput, tol: number = 0): boolean {
  const M = parseMatrix('istril', A);
  const effTol = assertMatrixTolerance('istril', tol, 0);
  return checkBandedCore(M, M.rows, 0, effTol);
}

/**
 * Determine whether matrix `A` is upper triangular (all entries below the main diagonal
 * are zero within `tol`), matching MATLAB `istriu(A)`. Supports rectangular matrices.
 *
 * @param A - Real or complex matrix input.
 * @param tol - Optional non-negative tolerance (default `0`).
 * @returns `true` if all entries with `i > j` have magnitude `<= tol`.
 */
export function istriu(A: ComplexOrRealMatrixInput, tol: number = 0): boolean {
  const M = parseMatrix('istriu', A);
  const effTol = assertMatrixTolerance('istriu', tol, 0);
  return checkBandedCore(M, 0, M.cols, effTol);
}

/**
 * Determine whether matrix `A` lies within lower bandwidth `lower` and upper bandwidth
 * `upper`, matching MATLAB `isbanded(A, lower, upper)`.
 *
 * @param A - Real or complex matrix input.
 * @param lower - Non-negative integer lower bandwidth (`i - j <= lower`).
 * @param upper - Non-negative integer upper bandwidth (`j - i <= upper`).
 * @param tol - Optional non-negative tolerance (default `0`).
 * @returns `true` if all entries outside the specified band have magnitude `<= tol`.
 */
export function isbanded(
  A: ComplexOrRealMatrixInput,
  lower: number,
  upper: number,
  tol: number = 0
): boolean {
  const M = parseMatrix('isbanded', A);
  const lo = requireNonNegInt('isbanded', 'lower', lower);
  const hi = requireNonNegInt('isbanded', 'upper', upper);
  const effTol = assertMatrixTolerance('isbanded', tol, 0);
  return checkBandedCore(M, lo, hi, effTol);
}

// =============================================================================
// Mathematica Shape & Structure Predicates (17)
// =============================================================================

/** True when a value is an array/matrix container rather than a scalar element. */
function isNestedContainer(value: unknown): boolean {
  return (
    Array.isArray(value) ||
    ArrayBuffer.isView(value) ||
    isDenseMatrix(value) ||
    isSparseMatrix(value) ||
    isBoxedMatrixLike(value)
  );
}

/**
 * Test whether `expr` is a non-empty square 2-D matrix, matching Wolfram `SquareMatrixQ[expr]`.
 *
 * Returns `false` (without throwing) for scalars, 1-D arrays, jagged arrays, higher-rank
 * nested arrays, empty arrays `[]`, or rectangular non-square matrices.
 *
 * @param expr - Arbitrary value to test.
 * @returns `true` if `expr` is a non-empty square 2-D matrix.
 */
export function SquareMatrixQ(expr: unknown): boolean {
  if (isDenseMatrix(expr) || isSparseMatrix(expr)) {
    return expr.rows > 0 && expr.rows === expr.cols;
  }
  if (isPackedMatrixDescriptor(expr)) {
    return expr.rows > 0 && expr.rows === expr.cols && expr.data.length === expr.rows * expr.cols;
  }
  if (isBoxedMatrixLike(expr)) {
    const shape = expr.size();
    return shape.length === 2 && shape[0] > 0 && shape[0] === shape[1];
  }
  if (!Array.isArray(expr) || expr.length === 0) return false;
  const n = expr.length;
  for (let i = 0; i < n; i++) {
    const row = expr[i];
    if (!Array.isArray(row) || row.length !== n) return false;
    for (let j = 0; j < n; j++) {
      if (isNestedContainer(row[j])) return false;
    }
  }
  return true;
}

/**
 * Test whether `expr` is a 1-D vector (flat list or typed array of non-container elements),
 * matching Wolfram `VectorQ[expr]` and `VectorQ[expr, test]`.
 *
 * Returns `false` (without throwing) for scalars, 2-D matrices, or nested arrays.
 *
 * @param expr - Arbitrary value to test.
 * @param test - Optional element predicate that every element must satisfy.
 * @returns `true` if `expr` is a 1-D vector (and every element passes `test`, if given).
 */
export function VectorQ(expr: unknown, test?: (entry: unknown) => boolean): boolean {
  if (test !== undefined && typeof test !== 'function') {
    throw new TypeError(`VectorQ: test must be a function, got ${typeNameOf(test)}`);
  }

  if (ArrayBuffer.isView(expr)) {
    if (
      expr instanceof Float64Array ||
      expr instanceof Float32Array ||
      expr instanceof Int8Array ||
      expr instanceof Uint8Array ||
      expr instanceof Uint8ClampedArray ||
      expr instanceof Int16Array ||
      expr instanceof Uint16Array ||
      expr instanceof Int32Array ||
      expr instanceof Uint32Array
    ) {
      if (!test) return true;
      for (let i = 0; i < expr.length; i++) {
        if (!test(expr[i])) return false;
      }
      return true;
    }
    return false;
  }

  if (isBoxedMatrixLike(expr)) {
    const shape = expr.size();
    if (shape.length !== 1) return false;
    const raw = expr.toArray();
    if (!Array.isArray(raw)) return false;
    for (let i = 0; i < raw.length; i++) {
      if (isNestedContainer(raw[i])) return false;
      if (test && !test(raw[i])) return false;
    }
    return true;
  }

  if (!Array.isArray(expr)) return false;
  for (let i = 0; i < expr.length; i++) {
    const el = expr[i];
    if (isNestedContainer(el)) return false;
    if (test && !test(el)) return false;
  }
  return true;
}

/**
 * Test whether `A` is a non-empty symmetric matrix (`A = Aᵀ`), matching Wolfram
 * `SymmetricMatrixQ[A]`.
 *
 * @param A - Real or complex matrix input.
 * @param tol - Optional non-negative tolerance (defaults to `1e-12 * max(1, ||A||_max)`).
 * @returns `true` if `A` is non-empty, square, finite, and symmetric within `tol`.
 */
export function SymmetricMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean {
  const M = parseMatrix('SymmetricMatrixQ', A);
  if (M.rows === 0 || M.rows !== M.cols || !isAllFiniteMatrix(M)) return false;
  const effTol = resolveQTol('SymmetricMatrixQ', tol, maxEntryAbs(M));
  return checkSymmetryCore(M, 1, false, effTol);
}

/**
 * Test whether `A` is a non-empty antisymmetric / skew-symmetric matrix (`A = -Aᵀ`),
 * matching Wolfram `AntisymmetricMatrixQ[A]`.
 *
 * @param A - Real or complex matrix input.
 * @param tol - Optional non-negative tolerance (defaults to `1e-12 * max(1, ||A||_max)`).
 * @returns `true` if `A` is non-empty, square, finite, and antisymmetric within `tol`.
 */
export function AntisymmetricMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean {
  const M = parseMatrix('AntisymmetricMatrixQ', A);
  if (M.rows === 0 || M.rows !== M.cols || !isAllFiniteMatrix(M)) return false;
  const effTol = resolveQTol('AntisymmetricMatrixQ', tol, maxEntryAbs(M));
  return checkSymmetryCore(M, -1, false, effTol);
}

/**
 * Test whether `A` is a non-empty Hermitian matrix (`A = Aᴴ`), matching Wolfram
 * `HermitianMatrixQ[A]`.
 *
 * @param A - Real or complex matrix input.
 * @param tol - Optional non-negative tolerance (defaults to `1e-12 * max(1, ||A||_max)`).
 * @returns `true` if `A` is non-empty, square, finite, and Hermitian within `tol`.
 */
export function HermitianMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean {
  const M = parseMatrix('HermitianMatrixQ', A);
  if (M.rows === 0 || M.rows !== M.cols || !isAllFiniteMatrix(M)) return false;
  const effTol = resolveQTol('HermitianMatrixQ', tol, maxEntryAbs(M));
  return checkSymmetryCore(M, 1, true, effTol);
}

/**
 * Test whether `A` is a non-empty antihermitian / skew-Hermitian matrix (`A = -Aᴴ`),
 * matching Wolfram `AntihermitianMatrixQ[A]`.
 *
 * @param A - Real or complex matrix input.
 * @param tol - Optional non-negative tolerance (defaults to `1e-12 * max(1, ||A||_max)`).
 * @returns `true` if `A` is non-empty, square, finite, and antihermitian within `tol`.
 */
export function AntihermitianMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean {
  const M = parseMatrix('AntihermitianMatrixQ', A);
  if (M.rows === 0 || M.rows !== M.cols || !isAllFiniteMatrix(M)) return false;
  const effTol = resolveQTol('AntihermitianMatrixQ', tol, maxEntryAbs(M));
  return checkSymmetryCore(M, -1, true, effTol);
}

/**
 * Test whether `A` is a non-empty diagonal matrix (all entries off diagonal `k` are zero
 * within `tol`), matching Wolfram `DiagonalMatrixQ[A]`.
 *
 * @param A - Real or complex matrix input.
 * @param tolOrOptions - Optional numeric tolerance or `{ tol?, k? }`.
 * @returns `true` if `A` is non-empty, finite, and diagonal within tolerance.
 */
export function DiagonalMatrixQ(
  A: ComplexOrRealMatrixInput,
  tolOrOptions?: number | TriangularPredicateOptions
): boolean {
  const M = parseMatrix('DiagonalMatrixQ', A);
  if (M.rows === 0 || M.cols === 0 || !isAllFiniteMatrix(M)) return false;
  const { tol, k } = parseTriangularArgs('DiagonalMatrixQ', tolOrOptions, maxEntryAbs(M));
  const { rows, cols, re, im } = M;
  for (let i = 0; i < rows; i++) {
    const reRow = re[i];
    const imRow = im ? im[i] : null;
    for (let j = 0; j < cols; j++) {
      if (j - i !== k) {
        const mag = imRow !== null ? Math.hypot(reRow[j], imRow[j]) : Math.abs(reRow[j]);
        if (mag > tol) return false;
      }
    }
  }
  return true;
}

/**
 * Test whether `A` is a non-empty lower-triangular matrix (entries with `j > i + k` are
 * zero within `tol`), matching Wolfram `LowerTriangularMatrixQ[A]`.
 *
 * @param A - Real or complex matrix input.
 * @param tolOrOptions - Optional numeric tolerance or `{ tol?, k? }`.
 * @returns `true` if `A` is non-empty, finite, and lower triangular within tolerance.
 */
export function LowerTriangularMatrixQ(
  A: ComplexOrRealMatrixInput,
  tolOrOptions?: number | TriangularPredicateOptions
): boolean {
  const M = parseMatrix('LowerTriangularMatrixQ', A);
  if (M.rows === 0 || M.cols === 0 || !isAllFiniteMatrix(M)) return false;
  const { tol, k } = parseTriangularArgs('LowerTriangularMatrixQ', tolOrOptions, maxEntryAbs(M));
  const { rows, cols, re, im } = M;
  for (let i = 0; i < rows; i++) {
    const reRow = re[i];
    const imRow = im ? im[i] : null;
    for (let j = Math.max(0, i + k + 1); j < cols; j++) {
      const mag = imRow !== null ? Math.hypot(reRow[j], imRow[j]) : Math.abs(reRow[j]);
      if (mag > tol) return false;
    }
  }
  return true;
}

/**
 * Test whether `A` is a non-empty upper-triangular matrix (entries with `j < i + k` are
 * zero within `tol`), matching Wolfram `UpperTriangularMatrixQ[A]`.
 *
 * @param A - Real or complex matrix input.
 * @param tolOrOptions - Optional numeric tolerance or `{ tol?, k? }`.
 * @returns `true` if `A` is non-empty, finite, and upper triangular within tolerance.
 */
export function UpperTriangularMatrixQ(
  A: ComplexOrRealMatrixInput,
  tolOrOptions?: number | TriangularPredicateOptions
): boolean {
  const M = parseMatrix('UpperTriangularMatrixQ', A);
  if (M.rows === 0 || M.cols === 0 || !isAllFiniteMatrix(M)) return false;
  const { tol, k } = parseTriangularArgs('UpperTriangularMatrixQ', tolOrOptions, maxEntryAbs(M));
  const { rows, cols, re, im } = M;
  for (let i = 0; i < rows; i++) {
    const reRow = re[i];
    const imRow = im ? im[i] : null;
    const jLim = Math.min(cols, i + k);
    for (let j = 0; j < jLim; j++) {
      const mag = imRow !== null ? Math.hypot(reRow[j], imRow[j]) : Math.abs(reRow[j]);
      if (mag > tol) return false;
    }
  }
  return true;
}

/** Options of `OrthogonalMatrixQ` and `UnitaryMatrixQ` (#1704). */
export interface OrthogonalityOptions {
  /** Absolute tolerance of the test (Wolfram `Tolerance`). */
  tolerance?: number;
  /** Whether the columns must have length 1 (Wolfram `Normalized`). Default `true`. */
  normalized?: boolean;
}

/** Read `tol` or `{ tolerance, normalized }`. */
function orthogonalityOptions(
  fn: string,
  value: number | OrthogonalityOptions | undefined
): { tolerance: number | undefined; normalized: boolean } {
  if (typeof value !== 'object' || value === null) return { tolerance: value, normalized: true };
  const { tolerance, normalized = true } = value;
  if (typeof normalized !== 'boolean') throw new TypeError(`${fn}: normalized must be a boolean`);
  return { tolerance, normalized };
}

/**
 * Test whether `A` is an orthogonal matrix, matching Wolfram `OrthogonalMatrixQ[A]`.
 *
 * Checks `Aᵀ · A = I` when `rows >= cols` and `A · Aᵀ = I` when `rows < cols`
 * (using the non-conjugated transpose, matching Wolfram Language).
 *
 * @param A - Real or complex matrix input.
 * @param tolOrOptions - Optional non-negative tolerance (defaults to
 *   `1e-12 * max(1, ||A||_max²)`), or `{ tolerance, normalized }`. With `normalized: false`
 *   (Wolfram `Normalized -> False`) the columns must be orthogonal, but can have any length (#1704).
 * @returns `true` if `A` is non-empty, finite, and orthogonal within the tolerance.
 */
export function OrthogonalMatrixQ(
  A: ComplexOrRealMatrixInput,
  tolOrOptions?: number | OrthogonalityOptions
): boolean {
  const { tolerance: tol, normalized } = orthogonalityOptions('OrthogonalMatrixQ', tolOrOptions);
  const M = parseMatrix('OrthogonalMatrixQ', A);
  if (M.rows === 0 || M.cols === 0 || !isAllFiniteMatrix(M)) return false;
  const scale = maxEntryAbs(M);
  const effTol = resolveQTol('OrthogonalMatrixQ', tol, scale * scale);
  const { rows, cols, re, im } = M;

  if (rows >= cols) {
    // Check A^T * A = I_cols
    for (let i = 0; i < cols; i++) {
      for (let j = i; j < cols; j++) {
        let sumRe = 0;
        let sumIm = 0;
        for (let k = 0; k < rows; k++) {
          const ar = re[k][i];
          const br = re[k][j];
          if (im) {
            const ai = im[k][i];
            const bi = im[k][j];
            sumRe += ar * br - ai * bi;
            sumIm += ar * bi + ai * br;
          } else {
            sumRe += ar * br;
          }
        }
        if (i === j && !normalized) continue;
        const target = i === j ? 1 : 0;
        if (Math.hypot(sumRe - target, sumIm) > effTol) return false;
      }
    }
    return true;
  }

  // rows < cols: check A * A^T = I_rows
  for (let i = 0; i < rows; i++) {
    for (let j = i; j < rows; j++) {
      let sumRe = 0;
      let sumIm = 0;
      for (let k = 0; k < cols; k++) {
        const ar = re[i][k];
        const br = re[j][k];
        if (im) {
          const ai = im[i][k];
          const bi = im[j][k];
          sumRe += ar * br - ai * bi;
          sumIm += ar * bi + ai * br;
        } else {
          sumRe += ar * br;
        }
      }
      if (i === j && !normalized) continue;
      const target = i === j ? 1 : 0;
      if (Math.hypot(sumRe - target, sumIm) > effTol) return false;
    }
  }
  return true;
}

/**
 * Test whether square matrix `A` is normal (`Aᴴ A = A Aᴴ`), matching Wolfram
 * `NormalMatrixQ[A]`.
 *
 * @param A - Real or complex matrix input.
 * @param tol - Optional non-negative tolerance (defaults to `1e-12 * max(1, ||A||_max²)`).
 * @returns `true` if `A` is non-empty, square, finite, and satisfies `‖AᴴA - AAᴴ‖_max <= tol`.
 */
export function NormalMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean {
  const M = parseMatrix('NormalMatrixQ', A);
  if (M.rows === 0 || M.rows !== M.cols || !isAllFiniteMatrix(M)) return false;
  const scale = maxEntryAbs(M);
  const effTol = resolveQTol('NormalMatrixQ', tol, scale * scale);
  const n = M.rows;
  const { re, im } = M;

  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      // (A^H A)_{ij} = sum_k conj(A_{ki}) * A_{kj}
      // (A A^H)_{ij} = sum_k A_{ik} * conj(A_{jk})
      let lhsRe = 0;
      let lhsIm = 0;
      let rhsRe = 0;
      let rhsIm = 0;
      if (!im) {
        for (let k = 0; k < n; k++) {
          lhsRe += re[k][i] * re[k][j];
          rhsRe += re[i][k] * re[j][k];
        }
        if (Math.abs(lhsRe - rhsRe) > effTol) return false;
      } else {
        for (let k = 0; k < n; k++) {
          const a1r = re[k][i];
          const a1i = im[k][i];
          const a2r = re[k][j];
          const a2i = im[k][j];
          lhsRe += a1r * a2r + a1i * a2i;
          lhsIm += a1r * a2i - a1i * a2r;

          const b1r = re[i][k];
          const b1i = im[i][k];
          const b2r = re[j][k];
          const b2i = im[j][k];
          rhsRe += b1r * b2r + b1i * b2i;
          rhsIm += b1i * b2r - b1r * b2i;
        }
        if (Math.hypot(lhsRe - rhsRe, lhsIm - rhsIm) > effTol) return false;
      }
    }
  }
  return true;
}

/**
 * Compute the real eigenvalues of the Hermitian part `H = (A + Aᴴ) / 2` along with
 * its entry scale `max |H_ij|`.
 *
 * For complex `H = ReH + i ImH`, eigenvalues of the Hermitian matrix `H` equal the
 * eigenvalues of the real symmetric `2n × 2n` block matrix `[[ReH, -ImH], [ImH, ReH]]`.
 */
function hermitianPartSpectrum(M: ParsedMatrix): { eigenvalues: number[]; scale: number } {
  const n = M.rows;
  const { re, im } = M;

  if (!im) {
    const H = zeros2D(n, n);
    let scale = 0;
    for (let i = 0; i < n; i++) {
      H[i][i] = re[i][i];
      if (Math.abs(re[i][i]) > scale) scale = Math.abs(re[i][i]);
      for (let j = i + 1; j < n; j++) {
        const v = 0.5 * (re[i][j] + re[j][i]);
        H[i][j] = v;
        H[j][i] = v;
        if (Math.abs(v) > scale) scale = Math.abs(v);
      }
    }
    if (n === 1) return { eigenvalues: [H[0][0]], scale };
    const vals = eigvals(H).map((ev) => ev.re);
    return { eigenvalues: vals, scale };
  }

  // Complex Hermitian part H = ReH + i ImH -> real symmetric 2n × 2n representation.
  const B = zeros2D(2 * n, 2 * n);
  let scale = 0;
  for (let i = 0; i < n; i++) {
    const diag = re[i][i];
    B[i][i] = diag;
    B[i + n][i + n] = diag;
    if (Math.abs(diag) > scale) scale = Math.abs(diag);
    for (let j = i + 1; j < n; j++) {
      const hr = 0.5 * (re[i][j] + re[j][i]);
      const hi = 0.5 * (im[i][j] - im[j][i]);
      const mag = Math.hypot(hr, hi);
      if (mag > scale) scale = mag;

      B[i][j] = hr;
      B[j][i] = hr;
      B[i + n][j + n] = hr;
      B[j + n][i + n] = hr;

      B[i][j + n] = -hi;
      B[j][i + n] = hi;
      B[i + n][j] = hi;
      B[j + n][i] = -hi;
    }
  }
  const vals = eigvals(B).map((ev) => ev.re);
  return { eigenvalues: vals, scale };
}

/**
 * Test whether square matrix `A` is positive definite (`Re(xᴴ A x) > 0` for all `x ≠ 0`),
 * matching Wolfram `PositiveDefiniteMatrixQ[A]` and SymPy `Matrix.is_positive_definite`.
 *
 * @param A - Real or complex square matrix input.
 * @param tol - Optional non-negative tolerance (defaults to `1e-12 * max(1, ||H||_max)`).
 * @returns `true` if all eigenvalues of `(A + Aᴴ)/2` are strictly greater than `tol`.
 */
export function PositiveDefiniteMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean {
  const M = parseMatrix('PositiveDefiniteMatrixQ', A);
  if (M.rows === 0 || M.rows !== M.cols || !isAllFiniteMatrix(M)) return false;
  const { eigenvalues, scale } = hermitianPartSpectrum(M);
  const effTol = resolveQTol('PositiveDefiniteMatrixQ', tol, scale);
  return eigenvalues.every((ev) => ev > effTol);
}

/**
 * Test whether square matrix `A` is positive semidefinite (`Re(xᴴ A x) >= 0` for all `x`),
 * matching Wolfram `PositiveSemidefiniteMatrixQ[A]` and SymPy `Matrix.is_positive_semidefinite`.
 *
 * @param A - Real or complex square matrix input.
 * @param tol - Optional non-negative tolerance (defaults to `1e-12 * max(1, ||H||_max)`).
 * @returns `true` if all eigenvalues of `(A + Aᴴ)/2` are `>= -tol`.
 */
export function PositiveSemidefiniteMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean {
  const M = parseMatrix('PositiveSemidefiniteMatrixQ', A);
  if (M.rows === 0 || M.rows !== M.cols || !isAllFiniteMatrix(M)) return false;
  const { eigenvalues, scale } = hermitianPartSpectrum(M);
  const effTol = resolveQTol('PositiveSemidefiniteMatrixQ', tol, scale);
  return eigenvalues.every((ev) => ev >= -effTol);
}

/**
 * Test whether square matrix `A` is negative definite (`Re(xᴴ A x) < 0` for all `x ≠ 0`),
 * matching Wolfram `NegativeDefiniteMatrixQ[A]` and SymPy `Matrix.is_negative_definite`.
 *
 * @param A - Real or complex square matrix input.
 * @param tol - Optional non-negative tolerance (defaults to `1e-12 * max(1, ||H||_max)`).
 * @returns `true` if all eigenvalues of `(A + Aᴴ)/2` are strictly less than `-tol`.
 */
export function NegativeDefiniteMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean {
  const M = parseMatrix('NegativeDefiniteMatrixQ', A);
  if (M.rows === 0 || M.rows !== M.cols || !isAllFiniteMatrix(M)) return false;
  const { eigenvalues, scale } = hermitianPartSpectrum(M);
  const effTol = resolveQTol('NegativeDefiniteMatrixQ', tol, scale);
  return eigenvalues.every((ev) => ev < -effTol);
}

/**
 * Test whether square matrix `A` is negative semidefinite (`Re(xᴴ A x) <= 0` for all `x`),
 * matching Wolfram `NegativeSemidefiniteMatrixQ[A]` and SymPy `Matrix.is_negative_semidefinite`.
 *
 * @param A - Real or complex square matrix input.
 * @param tol - Optional non-negative tolerance (defaults to `1e-12 * max(1, ||H||_max)`).
 * @returns `true` if all eigenvalues of `(A + Aᴴ)/2` are `<= tol`.
 */
export function NegativeSemidefiniteMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean {
  const M = parseMatrix('NegativeSemidefiniteMatrixQ', A);
  if (M.rows === 0 || M.rows !== M.cols || !isAllFiniteMatrix(M)) return false;
  const { eigenvalues, scale } = hermitianPartSpectrum(M);
  const effTol = resolveQTol('NegativeSemidefiniteMatrixQ', tol, scale);
  return eigenvalues.every((ev) => ev <= effTol);
}

/**
 * Test whether square matrix `A` is indefinite (its Hermitian part `(A + Aᴴ)/2` has both
 * a strictly positive and a strictly negative eigenvalue), matching Wolfram
 * `IndefiniteMatrixQ[A]` and SymPy `Matrix.is_indefinite`.
 *
 * @param A - Real or complex square matrix input.
 * @param tol - Optional non-negative tolerance (defaults to `1e-12 * max(1, ||H||_max)`).
 * @returns `true` if `(A + Aᴴ)/2` has at least one eigenvalue `> tol` and one `< -tol`.
 */
export function IndefiniteMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean {
  const M = parseMatrix('IndefiniteMatrixQ', A);
  if (M.rows === 0 || M.rows !== M.cols || !isAllFiniteMatrix(M)) return false;
  const { eigenvalues, scale } = hermitianPartSpectrum(M);
  const effTol = resolveQTol('IndefiniteMatrixQ', tol, scale);
  let hasPos = false;
  let hasNeg = false;
  for (const ev of eigenvalues) {
    if (ev > effTol) hasPos = true;
    if (ev < -effTol) hasNeg = true;
  }
  return hasPos && hasNeg;
}

/** Test diagonalizability of a real square matrix `R` over `ℂ`. */
function isRealMatrixDiagonalizable(R: number[][], rankTol: number): boolean {
  const n = R.length;
  if (n <= 1) return true;

  const res = eig(R, { computeVectors: true });
  // Check staircase defective-Jordan-block detector first.
  if (res.repeatedEigenvalues.some((rep) => rep.defective)) {
    return false;
  }

  // Also verify numerical nonsingularity of the unit-normalized complex eigenvector matrix V.
  // Each eigenvector k is column k: (vectors[k] + i * vectorsIm[k]).
  let hasComplexVec = false;
  for (let k = 0; k < n && !hasComplexVec; k++) {
    const imRow = res.vectorsIm[k];
    for (let i = 0; i < n; i++) {
      if (imRow[i] !== 0) {
        hasComplexVec = true;
        break;
      }
    }
  }

  if (!hasComplexVec) {
    const V = zeros2D(n, n);
    for (let k = 0; k < n; k++) {
      let norm = 0;
      for (let i = 0; i < n; i++) norm += res.vectors[k][i] * res.vectors[k][i];
      norm = Math.sqrt(norm);
      if (norm === 0 || !Number.isFinite(norm)) return false;
      for (let i = 0; i < n; i++) V[i][k] = res.vectors[k][i] / norm;
    }
    const sv = singularValues(V);
    const minSv = sv[sv.length - 1];
    return Number.isFinite(minSv) && minSv > rankTol;
  }

  // Complex eigenvectors: realification [[ReV, -ImV], [ImV, ReV]] has the same singular values (doubled).
  const V2 = zeros2D(2 * n, 2 * n);
  for (let k = 0; k < n; k++) {
    let normSq = 0;
    for (let i = 0; i < n; i++) {
      const vr = res.vectors[k][i];
      const vi = res.vectorsIm[k][i];
      normSq += vr * vr + vi * vi;
    }
    const norm = Math.sqrt(normSq);
    if (norm === 0 || !Number.isFinite(norm)) return false;
    for (let i = 0; i < n; i++) {
      const vr = res.vectors[k][i] / norm;
      const vi = res.vectorsIm[k][i] / norm;
      V2[i][k] = vr;
      V2[i + n][k + n] = vr;
      V2[i][k + n] = -vi;
      V2[i + n][k] = vi;
    }
  }
  const sv = singularValues(V2);
  const minSv = sv[sv.length - 1];
  return Number.isFinite(minSv) && minSv > rankTol;
}

/**
 * Test whether square matrix `A` is diagonalizable over `ℂ`, matching Wolfram
 * `DiagonalizableMatrixQ[A]` and SymPy `Matrix.is_diagonalizable`.
 *
 * Normal matrices (`AᴴA = AAᴴ`) are unconditionally diagonalizable by the spectral
 * theorem. Non-normal real and complex matrices are checked via Jordan-block defectivity
 * detection (`eig().repeatedEigenvalues`) and eigenvector matrix conditioning.
 *
 * @param A - Real or complex square matrix input.
 * @param tol - Optional non-negative tolerance for normality and eigenvector independence
 *   (default `1e-10`).
 * @returns `true` if `A` is non-empty, square, finite, and diagonalizable over `ℂ`.
 */
export function DiagonalizableMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean {
  const M = parseMatrix('DiagonalizableMatrixQ', A);
  if (M.rows === 0 || M.rows !== M.cols || !isAllFiniteMatrix(M)) return false;
  const effTol =
    tol === undefined ? 1e-10 : assertMatrixTolerance('DiagonalizableMatrixQ', tol, 1e-10);
  const n = M.rows;
  if (n === 1) return true;

  // Spectral theorem fast path: every normal matrix (symmetric, Hermitian, orthogonal, unitary, etc.) is diagonalizable.
  const scale = maxEntryAbs(M);
  if (scale === 0) return true;
  if (NormalMatrixQ(A, tol === undefined ? DEFAULT_Q_TOL * Math.max(1, scale * scale) : effTol)) {
    return true;
  }

  if (!M.isComplex) {
    return isRealMatrixDiagonalizable(M.re, effTol);
  }

  // Complex non-normal matrix A = ReA + i ImA is diagonalizable over C iff its
  // realification M_real = [[ReA, -ImA], [ImA, ReA]] is diagonalizable over C.
  const im = M.im as number[][];
  const realified = zeros2D(2 * n, 2 * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      realified[i][j] = M.re[i][j];
      realified[i + n][j + n] = M.re[i][j];
      realified[i][j + n] = -im[i][j];
      realified[i + n][j] = im[i][j];
    }
  }
  return isRealMatrixDiagonalizable(realified, effTol);
}
