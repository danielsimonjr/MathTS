/**
 * Extended Cholesky Factorizations & Solvers (#1703)
 *
 * Implements MATLAB and SciPy Cholesky APIs:
 * - {@link chol} — MATLAB-style Cholesky factor (`'upper'` default or `'lower'`)
 * - {@link cholFlag} — MATLAB `[R, flag] = chol(A, triangle)` non-throwing SPD check
 * - {@link choFactor} / {@link cho_factor} — SciPy `(c, lower)` packed factor
 * - {@link choSolve} / {@link cho_solve} — SciPy triangular solve from a Cholesky factor
 * - {@link choleskyBanded} / {@link cholesky_banded} — SciPy banded Cholesky in `O(n · u²)`
 * - {@link choSolveBanded} / {@link cho_solve_banded} — SciPy banded triangular solve in `O(n · u)`
 *
 * @packageDocumentation
 */

import { NumericError, notSquareError } from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix, isDenseMatrix } from '../../types/DenseMatrix.js';
import { decompositionInputToNestedArray, type DecompositionMatrixInput } from '../as-packed.js';
import { cholesky } from '../triangular/cholesky.js';

/** Matrix input accepted by the #1703 decomposition routines. */
export type LinalgMatrixInput = DecompositionMatrixInput;

/** Triangle selector for MATLAB-style Cholesky (`'upper'` or `'lower'`). */
export type CholeskyTriangle = 'upper' | 'lower';

/** Result of {@link cholFlag} (MATLAB `[R, flag] = chol(A, triangle)`). */
export interface CholFlagResult {
  /** Upper- or lower-triangular factor of the leading `(flag - 1) × (flag - 1)` SPD minor (full `n × n` when `flag === 0`). */
  factor: number[][];
  /** Upper-triangular factor `R` (present when `triangle === 'upper'`). */
  R?: number[][];
  /** Lower-triangular factor `L` (present when `triangle === 'lower'`). */
  L?: number[][];
  /** `0` when `A` is positive definite, or the 1-based index `p` of the first non-positive pivot. */
  flag: number;
}

/** Options for {@link choFactor} and {@link choleskyBanded}. */
export interface ChoFactorOptions {
  /** When `true`, compute the lower-triangular factor `L` (`A = L Lᵀ`); default `false` (upper `U`, matching SciPy). */
  lower?: boolean;
  /** When `true` (default), reject `NaN` or `±Infinity` entries with a `RangeError`. */
  checkFinite?: boolean;
}

/** Packed factor returned by {@link choFactor} (matching SciPy `(c, lower)`). */
export interface ChoFactorResult {
  /** Triangular Cholesky factor (`L` when `lower === true`, `U` when `lower === false`). */
  c: number[][];
  /** Whether `c` stores the lower triangle (`true`) or upper triangle (`false`). */
  lower: boolean;
}

/** Factor input accepted by {@link choSolve}: either {@link ChoFactorResult} or a `[c, lower]` tuple. */
export type ChoFactorInput = ChoFactorResult | readonly [LinalgMatrixInput, boolean];

/** Options for {@link choSolve} and {@link choSolveBanded}. */
export interface ChoSolveOptions {
  /** When `true` (default), reject `NaN` or `±Infinity` entries with a `RangeError`. */
  checkFinite?: boolean;
}

/** Banded Cholesky factor input for {@link choSolveBanded}: `{ cb, lower }` or `[cb, lower]`. */
export type ChoBandedFactorInput =
  | { readonly cb: readonly (readonly number[])[] | DenseMatrix; readonly lower: boolean }
  | readonly [readonly (readonly number[])[] | DenseMatrix, boolean];

/** Validate finite entries in a 2-D numeric array. */
function assertFiniteMatrix(fnName: string, A: readonly (readonly number[])[]): void {
  for (let i = 0; i < A.length; i++) {
    const row = A[i];
    for (let j = 0; j < row.length; j++) {
      if (!Number.isFinite(row[j])) {
        throw new RangeError(`${fnName}: matrix contains non-finite entry at (${i}, ${j})`);
      }
    }
  }
}

/** Validate finite entries in a 1-D vector or 2-D matrix RHS. */
function readRhsMatrix(
  fnName: string,
  b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix,
  n: number,
  checkFinite: boolean
): { cols: number; isVector: boolean; rows: number[][] } {
  if (isDenseMatrix(b)) {
    const arr = b.toArray();
    if (arr.length !== n) {
      throw new RangeError(`${fnName}: RHS row count ${arr.length} does not match ${n}`);
    }
    if (checkFinite) assertFiniteMatrix(fnName, arr);
    return { cols: b.cols, isVector: false, rows: arr };
  }
  if (b instanceof Float64Array) {
    if (b.length !== n) {
      throw new RangeError(`${fnName}: RHS length ${b.length} does not match ${n}`);
    }
    const rows: number[][] = new Array(n);
    for (let i = 0; i < n; i++) {
      if (checkFinite && !Number.isFinite(b[i])) {
        throw new RangeError(`${fnName}: RHS contains non-finite entry at index ${i}`);
      }
      rows[i] = [b[i]];
    }
    return { cols: 1, isVector: true, rows };
  }
  if (!Array.isArray(b)) {
    throw new TypeError(`${fnName}: RHS must be a vector, 2-D array, or DenseMatrix`);
  }
  if (b.length === 0) {
    if (n !== 0) {
      throw new RangeError(`${fnName}: RHS length 0 does not match ${n}`);
    }
    return { cols: 1, isVector: true, rows: [] };
  }
  if (Array.isArray(b[0])) {
    const mat = b as readonly (readonly number[])[];
    if (mat.length !== n) {
      throw new RangeError(`${fnName}: RHS row count ${mat.length} does not match ${n}`);
    }
    const k = mat[0].length;
    const rows: number[][] = new Array(n);
    for (let i = 0; i < n; i++) {
      if (!Array.isArray(mat[i]) || mat[i].length !== k) {
        throw new TypeError(`${fnName}: RHS matrix must be rectangular`);
      }
      const r = new Array<number>(k);
      for (let j = 0; j < k; j++) {
        const v = mat[i][j];
        if (typeof v !== 'number') {
          throw new TypeError(`${fnName}: RHS entries must be numbers`);
        }
        if (checkFinite && !Number.isFinite(v)) {
          throw new RangeError(`${fnName}: RHS contains non-finite entry at (${i}, ${j})`);
        }
        r[j] = v;
      }
      rows[i] = r;
    }
    return { cols: k, isVector: false, rows };
  }
  const vec = b as readonly number[];
  if (vec.length !== n) {
    throw new RangeError(`${fnName}: RHS length ${vec.length} does not match ${n}`);
  }
  const rows: number[][] = new Array(n);
  for (let i = 0; i < n; i++) {
    const v = vec[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fnName}: RHS entries must be numbers`);
    }
    if (checkFinite && !Number.isFinite(v)) {
      throw new RangeError(`${fnName}: RHS contains non-finite entry at index ${i}`);
    }
    rows[i] = [v];
  }
  return { cols: 1, isVector: true, rows };
}

/**
 * MATLAB-style Cholesky factorization: returns upper-triangular `R` (`Rᵀ R = A`) by default,
 * or lower-triangular `L` (`L Lᵀ = A`) when `triangle === 'lower'`.
 *
 * @param A - Symmetric positive-definite matrix (`DenseMatrix` or 2-D array).
 * @param triangle - `'upper'` (default, MATLAB convention) or `'lower'`.
 * @returns Triangular Cholesky factor (`DenseMatrix` when `A` is a `DenseMatrix`, else `number[][]`).
 * @throws TypeError if `triangle` is not `'upper'` or `'lower'`.
 * @throws Error if `A` is not square or not positive definite.
 */
export function chol(A: DenseMatrix, triangle?: CholeskyTriangle): DenseMatrix;
export function chol(A: LinalgMatrixInput, triangle?: CholeskyTriangle): number[][] | DenseMatrix;
export function chol(
  A: LinalgMatrixInput,
  triangle: CholeskyTriangle = 'upper'
): number[][] | DenseMatrix {
  if (triangle !== 'upper' && triangle !== 'lower') {
    throw new TypeError(`chol: triangle must be 'upper' or 'lower' (got "${String(triangle)}")`);
  }
  const factor =
    triangle === 'upper' ? cholesky(A, { upper: true }).U : cholesky(A, { lower: true }).L;
  return isDenseMatrix(A) ? factor : factor.toArray();
}

/**
 * MATLAB `[R, flag] = chol(A, triangle)`: computes the Cholesky factor without throwing
 * on non-positive-definite matrices.
 *
 * When `A` is positive definite, `flag === 0` and `factor` is the full `n × n` factor.
 * When `A` fails positive definiteness at pivot `p` (1-based), `flag === p` and `factor`
 * is the `(p - 1) × (p - 1)` Cholesky factor of the leading SPD principal minor.
 *
 * @param A - Square matrix.
 * @param triangle - `'upper'` (default) or `'lower'`.
 * @returns `{ factor, R?, L?, flag }`.
 */
export function cholFlag(
  A: LinalgMatrixInput,
  triangle: CholeskyTriangle = 'upper'
): CholFlagResult {
  if (triangle !== 'upper' && triangle !== 'lower') {
    throw new TypeError(
      `cholFlag: triangle must be 'upper' or 'lower' (got "${String(triangle)}")`
    );
  }
  const rows = decompositionInputToNestedArray(A);
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    if (rows[i].length !== n) {
      throw notSquareError(`cholFlag: matrix must be square (got ${n}×${rows[i].length})`);
    }
  }
  assertFiniteMatrix('cholFlag', rows);

  const L: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let failIdx = 0; // 0 = success; 1..n = 1-based failing column/row

  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = triangle === 'upper' ? rows[j][i] : rows[i][j];
      for (let k = 0; k < j; k++) {
        sum -= L[i][k] * L[j][k];
      }
      if (i === j) {
        if (sum <= 0 || !Number.isFinite(sum)) {
          failIdx = i + 1;
          break;
        }
        L[i][j] = Math.sqrt(sum);
      } else {
        L[i][j] = sum / L[j][j];
      }
    }
    if (failIdx !== 0) break;
  }

  const m = failIdx === 0 ? n : failIdx - 1;
  if (triangle === 'upper') {
    const R: number[][] = Array.from({ length: m }, (_, i) => {
      const row = new Array<number>(m).fill(0);
      for (let j = i; j < m; j++) row[j] = L[j][i];
      return row;
    });
    return { factor: R, R, flag: failIdx };
  }

  const Ltrim: number[][] = Array.from({ length: m }, (_, i) => L[i].slice(0, m));
  return { factor: Ltrim, L: Ltrim, flag: failIdx };
}

/**
 * SciPy-style Cholesky factorization (`scipy.linalg.cho_factor`).
 *
 * Computes the Cholesky decomposition of symmetric positive-definite `A` for repeated
 * triangular solves with {@link choSolve}. Defaults to upper-triangular (`lower: false`),
 * matching SciPy.
 *
 * @param A - Square symmetric positive-definite matrix.
 * @param options - Optional `{ lower?: boolean, checkFinite?: boolean }`.
 * @returns `{ c, lower }` where `c` is the upper (`U`) or lower (`L`) triangular factor.
 */
export function choFactor(A: LinalgMatrixInput, options: ChoFactorOptions = {}): ChoFactorResult {
  const lower = options.lower ?? false;
  const checkFinite = options.checkFinite ?? true;
  if (typeof lower !== 'boolean') {
    throw new TypeError('choFactor: option "lower" must be a boolean');
  }
  const factor = lower
    ? cholesky(A, { lower: true, checkFinite }).L.toArray()
    : cholesky(A, { upper: true, checkFinite }).U.toArray();
  return { c: factor, lower };
}

/** SciPy snake_case alias of {@link choFactor}. */
export const cho_factor = choFactor;

/**
 * Solve the linear system `A x = b` given a Cholesky factorization from {@link choFactor}
 * (matching `scipy.linalg.cho_solve`).
 *
 * Reads only the active triangle of `c` (lower when `lower === true`, upper when `lower === false`).
 *
 * @param factor - `{ c, lower }` from {@link choFactor} or a `[c, lower]` tuple.
 * @param b - Right-hand side vector `number[]` / `Float64Array` or matrix `number[][]` / `DenseMatrix`.
 * @param options - Optional `{ checkFinite?: boolean }`.
 * @returns Solution vector `number[]` for a vector `b`, or `number[][]` for a matrix `b`.
 */
export function choSolve(
  factor: ChoFactorInput,
  b: readonly number[] | Float64Array,
  options?: ChoSolveOptions
): number[];
export function choSolve(
  factor: ChoFactorInput,
  b: readonly (readonly number[])[] | DenseMatrix,
  options?: ChoSolveOptions
): number[][];
export function choSolve(
  factor: ChoFactorInput,
  b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix,
  options?: ChoSolveOptions
): number[] | number[][];
export function choSolve(
  factor: ChoFactorInput,
  b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix,
  options: ChoSolveOptions = {}
): number[] | number[][] {
  const checkFinite = options.checkFinite ?? true;
  let cRaw: LinalgMatrixInput;
  let lower: boolean;
  if (Array.isArray(factor)) {
    if (factor.length !== 2 || typeof factor[1] !== 'boolean') {
      throw new TypeError('choSolve: tuple factor must be [c, lower: boolean]');
    }
    cRaw = factor[0];
    lower = factor[1];
  } else if (typeof factor === 'object' && factor !== null && 'c' in factor && 'lower' in factor) {
    cRaw = factor.c;
    lower = factor.lower;
  } else {
    throw new TypeError('choSolve: factor must be { c, lower } or [c, lower]');
  }

  const C = decompositionInputToNestedArray(cRaw);
  const n = C.length;
  for (let i = 0; i < n; i++) {
    if (C[i].length !== n) {
      throw notSquareError(`choSolve: factor must be square (got ${n}×${C[i].length})`);
    }
  }
  if (checkFinite) assertFiniteMatrix('choSolve', C);

  const rhs = readRhsMatrix('choSolve', b, n, checkFinite);
  if (n === 0) return rhs.isVector ? [] : [];

  for (let i = 0; i < n; i++) {
    if (C[i][i] === 0) {
      throw new NumericError({
        reason: 'singular',
        fn: 'choSolve',
        message: `choSolve: zero diagonal entry at index ${i}`,
      });
    }
  }

  const out: number[][] = Array.from({ length: n }, () => new Array<number>(rhs.cols).fill(0));
  const y = new Float64Array(n);

  for (let col = 0; col < rhs.cols; col++) {
    if (lower) {
      // L y = b
      for (let i = 0; i < n; i++) {
        let s = rhs.rows[i][col];
        for (let k = 0; k < i; k++) s -= C[i][k] * y[k];
        y[i] = s / C[i][i];
      }
      // Lᵀ x = y
      for (let i = n - 1; i >= 0; i--) {
        let s = y[i];
        for (let k = i + 1; k < n; k++) s -= C[k][i] * out[k][col];
        out[i][col] = s / C[i][i];
      }
    } else {
      // Uᵀ y = b
      for (let i = 0; i < n; i++) {
        let s = rhs.rows[i][col];
        for (let k = 0; k < i; k++) s -= C[k][i] * y[k];
        y[i] = s / C[i][i];
      }
      // U x = y
      for (let i = n - 1; i >= 0; i--) {
        let s = y[i];
        for (let k = i + 1; k < n; k++) s -= C[i][k] * out[k][col];
        out[i][col] = s / C[i][i];
      }
    }
  }

  return rhs.isVector ? out.map((r) => r[0]) : out;
}

/** SciPy snake_case alias of {@link choSolve}. */
export const cho_solve = choSolve;

/**
 * Cholesky decomposition of a symmetric positive-definite banded matrix
 * (matching `scipy.linalg.cholesky_banded`).
 *
 * Banded storage `ab` has shape `(u + 1, n)` where `u` is the half-bandwidth:
 * - Upper form (`lower: false`, default): `ab[u + i - j][j] = A[i][j]` for `max(0, j - u) <= i <= j`.
 * - Lower form (`lower: true`): `ab[i - j][j] = A[i][j]` for `j <= i <= min(n - 1, j + u)`.
 *
 * Runs in `O(n · u²)` time without densifying.
 *
 * @param ab - Banded storage matrix of shape `(u + 1) × n`.
 * @param options - Optional `{ lower?: boolean, checkFinite?: boolean }`.
 * @returns Banded Cholesky factor `cb` of the same shape `(u + 1) × n`.
 */
export function choleskyBanded(ab: LinalgMatrixInput, options: ChoFactorOptions = {}): number[][] {
  const lower = options.lower ?? false;
  const checkFinite = options.checkFinite ?? true;
  const rows = decompositionInputToNestedArray(ab);
  const bw1 = rows.length;
  if (bw1 === 0) return [];
  const n = rows[0].length;
  for (let i = 0; i < bw1; i++) {
    if (rows[i].length !== n) {
      throw new TypeError('choleskyBanded: ab must be a rectangular matrix');
    }
  }
  if (checkFinite) assertFiniteMatrix('choleskyBanded', rows);
  if (n === 0) return Array.from({ length: bw1 }, () => []);

  const u = bw1 - 1;
  const cb: number[][] = Array.from({ length: bw1 }, () => new Array<number>(n).fill(0));

  if (lower) {
    // Lower banded: A[i, j] stored at ab[i - j][j], diagonal at row 0.
    for (let j = 0; j < n; j++) {
      let diag = rows[0][j];
      const kStart = Math.max(0, j - u);
      for (let k = kStart; k < j; k++) {
        const ljk = cb[j - k][k];
        diag -= ljk * ljk;
      }
      if (diag <= 0 || !Number.isFinite(diag)) {
        throw new NumericError({
          reason: 'singular',
          fn: 'choleskyBanded',
          message: `choleskyBanded: leading minor of order ${j + 1} is not positive definite`,
        });
      }
      const ljj = Math.sqrt(diag);
      cb[0][j] = ljj;

      const iEnd = Math.min(n - 1, j + u);
      for (let i = j + 1; i <= iEnd; i++) {
        let sum = rows[i - j][j];
        const ks = Math.max(0, i - u);
        for (let k = ks; k < j; k++) {
          sum -= cb[i - k][k] * cb[j - k][k];
        }
        cb[i - j][j] = sum / ljj;
      }
    }
    return cb;
  }

  // Upper banded: A[i, j] stored at ab[u + i - j][j], diagonal at row u.
  // U^T U = A => for column j, i goes from max(0, j - u) to j.
  for (let j = 0; j < n; j++) {
    const iStart = Math.max(0, j - u);
    for (let i = iStart; i < j; i++) {
      let sum = rows[u + i - j][j];
      const kStart = Math.max(0, j - u);
      for (let k = kStart; k < i; k++) {
        sum -= cb[u + k - i][i] * cb[u + k - j][j];
      }
      cb[u + i - j][j] = sum / cb[u][i];
    }
    let diag = rows[u][j];
    for (let k = iStart; k < j; k++) {
      const ukj = cb[u + k - j][j];
      diag -= ukj * ukj;
    }
    if (diag <= 0 || !Number.isFinite(diag)) {
      throw new NumericError({
        reason: 'singular',
        fn: 'choleskyBanded',
        message: `choleskyBanded: leading minor of order ${j + 1} is not positive definite`,
      });
    }
    cb[u][j] = Math.sqrt(diag);
  }
  return cb;
}

/** SciPy snake_case alias of {@link choleskyBanded}. */
export const cholesky_banded = choleskyBanded;

/**
 * Solve the banded SPD linear system `A x = b` using a banded Cholesky factor from
 * {@link choleskyBanded} (matching `scipy.linalg.cho_solve_banded`).
 *
 * Runs in `O(n · u)` time per right-hand side column.
 *
 * @param factor - `{ cb, lower }` or `[cb, lower]` from {@link choleskyBanded}.
 * @param b - Right-hand side vector or matrix.
 * @param options - Optional `{ checkFinite?: boolean }`.
 * @returns Solution vector `number[]` or matrix `number[][]`.
 */
export function choSolveBanded(
  factor: ChoBandedFactorInput,
  b: readonly number[] | Float64Array,
  options?: ChoSolveOptions
): number[];
export function choSolveBanded(
  factor: ChoBandedFactorInput,
  b: readonly (readonly number[])[] | DenseMatrix,
  options?: ChoSolveOptions
): number[][];
export function choSolveBanded(
  factor: ChoBandedFactorInput,
  b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix,
  options?: ChoSolveOptions
): number[] | number[][];
export function choSolveBanded(
  factor: ChoBandedFactorInput,
  b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix,
  options: ChoSolveOptions = {}
): number[] | number[][] {
  const checkFinite = options.checkFinite ?? true;
  let cbRaw: readonly (readonly number[])[] | DenseMatrix;
  let lower: boolean;
  if (Array.isArray(factor)) {
    if (factor.length !== 2 || typeof factor[1] !== 'boolean') {
      throw new TypeError('choSolveBanded: tuple factor must be [cb, lower: boolean]');
    }
    cbRaw = factor[0];
    lower = factor[1];
  } else if (typeof factor === 'object' && factor !== null && 'cb' in factor && 'lower' in factor) {
    cbRaw = factor.cb;
    lower = factor.lower;
  } else {
    throw new TypeError('choSolveBanded: factor must be { cb, lower } or [cb, lower]');
  }

  const cb = isDenseMatrix(cbRaw)
    ? cbRaw.toArray()
    : decompositionInputToNestedArray(cbRaw as LinalgMatrixInput);
  const bw1 = cb.length;
  const n = bw1 > 0 ? cb[0].length : 0;
  if (checkFinite) assertFiniteMatrix('choSolveBanded', cb);
  const rhs = readRhsMatrix('choSolveBanded', b, n, checkFinite);
  if (n === 0) return rhs.isVector ? [] : [];
  const u = bw1 - 1;

  const diagRow = lower ? 0 : u;
  for (let j = 0; j < n; j++) {
    if (cb[diagRow][j] === 0) {
      throw new NumericError({
        reason: 'singular',
        fn: 'choSolveBanded',
        message: `choSolveBanded: zero diagonal at column ${j}`,
      });
    }
  }

  const out: number[][] = Array.from({ length: n }, () => new Array<number>(rhs.cols).fill(0));
  const y = new Float64Array(n);

  for (let col = 0; col < rhs.cols; col++) {
    if (lower) {
      // L y = b, where L[i, k] = cb[i - k][k] for max(0, i - u) <= k <= i
      for (let i = 0; i < n; i++) {
        let s = rhs.rows[i][col];
        const kStart = Math.max(0, i - u);
        for (let k = kStart; k < i; k++) s -= cb[i - k][k] * y[k];
        y[i] = s / cb[0][i];
      }
      // Lᵀ x = y, where Lᵀ[i, k] = L[k, i] = cb[k - i][i] for i <= k <= min(n - 1, i + u)
      for (let i = n - 1; i >= 0; i--) {
        let s = y[i];
        const kEnd = Math.min(n - 1, i + u);
        for (let k = i + 1; k <= kEnd; k++) s -= cb[k - i][i] * out[k][col];
        out[i][col] = s / cb[0][i];
      }
    } else {
      // Uᵀ y = b, where Uᵀ[i, k] = U[k, i] = cb[u + k - i][i] for max(0, i - u) <= k <= i
      for (let i = 0; i < n; i++) {
        let s = rhs.rows[i][col];
        const kStart = Math.max(0, i - u);
        for (let k = kStart; k < i; k++) s -= cb[u + k - i][i] * y[k];
        y[i] = s / cb[u][i];
      }
      // U x = y, where U[i, k] = cb[u + i - k][k] for i <= k <= min(n - 1, i + u)
      for (let i = n - 1; i >= 0; i--) {
        let s = y[i];
        const kEnd = Math.min(n - 1, i + u);
        for (let k = i + 1; k <= kEnd; k++) s -= cb[u + i - k][k] * out[k][col];
        out[i][col] = s / cb[u][i];
      }
    }
  }

  return rhs.isVector ? out.map((r) => r[0]) : out;
}

/** SciPy snake_case alias of {@link choSolveBanded}. */
export const cho_solve_banded = choSolveBanded;
