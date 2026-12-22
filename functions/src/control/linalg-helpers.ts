/**
 * Internal dense linear-algebra, complex-number, polynomial, and Lyapunov
 * helpers for `@danielsimonjr/mathts-functions` control systems.
 *
 * All helpers are strict-typed, zero-cast, and reuse `@danielsimonjr/mathts-matrix`
 * decompositions (`eig`, `eigvals`, `svd`, `singularValues`, `qr`, `matrixExpm`,
 * `matrixSchur`, `matMul`) where applicable.
 *
 * @packageDocumentation
 */

import { isComplex } from '@danielsimonjr/mathts-core';
import { complexDivideParts, notSquareError } from '@danielsimonjr/mathts-core/internal';
import {
  DenseMatrix,
  eig,
  eigvals,
  matMul,
  matrixExpm,
  matrixSchur,
  qr,
  singularValues,
  svd,
} from '@danielsimonjr/mathts-matrix';
import { nativeMatrixRows } from '../matrix-functions/acceleration/native-matrix-rows.js';
import type {
  ControlComplexInput,
  ComplexPoint,
  ControlMatrixInput,
  ControlVectorInput,
} from './types.js';

// ---------------------------------------------------------------------------
// Complex scalar helpers
// ---------------------------------------------------------------------------

/** Convert a real number, MathTS Complex, or `{ re, im }` object into a finite `ComplexPoint`. */
export function toComplexPoint(v: ControlComplexInput, name: string): ComplexPoint {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) {
      throw new RangeError(`${name}: complex/numeric value must be finite, got ${v}`);
    }
    return { re: v, im: 0 };
  }
  if (isComplex(v)) {
    const re = v.re;
    const im = v.im;
    if (!Number.isFinite(re) || !Number.isFinite(im)) {
      throw new RangeError(`${name}: complex value must have finite real and imaginary parts`);
    }
    return { re, im };
  }
  if (
    typeof v === 'object' &&
    v !== null &&
    're' in v &&
    'im' in v &&
    typeof v.re === 'number' &&
    typeof v.im === 'number'
  ) {
    if (!Number.isFinite(v.re) || !Number.isFinite(v.im)) {
      throw new RangeError(`${name}: complex value must have finite real and imaginary parts`);
    }
    return { re: v.re, im: v.im };
  }
  throw new TypeError(`${name}: expected a real or complex number`);
}

/** Complex addition. */
export function ctrlCAdd(a: ComplexPoint, b: ComplexPoint): ComplexPoint {
  return { re: a.re + b.re, im: a.im + b.im };
}

/** Complex subtraction. */
export function ctrlCSub(a: ComplexPoint, b: ComplexPoint): ComplexPoint {
  return { re: a.re - b.re, im: a.im - b.im };
}

/** Complex multiplication. */
export function ctrlCMul(a: ComplexPoint, b: ComplexPoint): ComplexPoint {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

/** Overflow-safe complex division via `@danielsimonjr/mathts-core/internal`. */
export function ctrlCDiv(a: ComplexPoint, b: ComplexPoint): ComplexPoint {
  if (b.re === 0 && b.im === 0) {
    return { re: Number.NaN, im: Number.NaN };
  }
  const out = { re: 0, im: 0 };
  complexDivideParts(a.re, a.im, b.re, b.im, out);
  return out;
}

/** Complex modulus `|z|`. */
export function cAbs(z: ComplexPoint): number {
  return Math.hypot(z.re, z.im);
}

/** Complex argument `atan2(im, re)` in `(-pi, pi]`. */
export function cArg(z: ComplexPoint): number {
  return Math.atan2(z.im, z.re);
}

/** Complex conjugate. */
export function cConj(z: ComplexPoint): ComplexPoint {
  return { re: z.re, im: -z.im };
}

/** Complex exponential `exp(z)`. */
export function cExp(z: ComplexPoint): ComplexPoint {
  const r = Math.exp(z.re);
  return { re: r * Math.cos(z.im), im: r * Math.sin(z.im) };
}

/** Clean tiny imaginary noise (below `tol`) to exact `0` and canonicalize `-0` to `0`. */
export function cleanComplex(z: ComplexPoint, tol = 1e-13): ComplexPoint {
  const re = Math.abs(z.re) < tol && Math.abs(z.im) < tol ? 0 : z.re === 0 ? 0 : z.re;
  const im = Math.abs(z.im) < tol * Math.max(1, Math.abs(z.re)) ? 0 : z.im === 0 ? 0 : z.im;
  return { re, im };
}

/** Sort complex points deterministically by real part then imaginary part. */
export function sortComplexPoints(pts: readonly ComplexPoint[]): ComplexPoint[] {
  return pts
    .map((p) => ({ re: p.re === 0 ? 0 : p.re, im: p.im === 0 ? 0 : p.im }))
    .sort((a, b) => {
      if (Math.abs(a.re - b.re) > 1e-12) return a.re - b.re;
      return a.im - b.im;
    });
}

/** Unwrap phase angles in radians (matching `numpy.unwrap`). */
export function unwrapRadians(angles: readonly number[]): number[] {
  const n = angles.length;
  if (n === 0) return [];
  const out = new Array<number>(n);
  out[0] = angles[0];
  let offset = 0;
  const twoPi = 2 * Math.PI;
  for (let i = 1; i < n; i++) {
    const prev = angles[i - 1];
    const curr = angles[i];
    if (!Number.isFinite(prev) || !Number.isFinite(curr)) {
      out[i] = curr;
      continue;
    }
    let diff = curr - prev;
    if (diff > Math.PI) {
      offset -= twoPi * Math.floor((diff + Math.PI) / twoPi);
    } else if (diff < -Math.PI) {
      offset += twoPi * Math.floor((-diff + Math.PI) / twoPi);
    }
    out[i] = curr + offset;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Dense matrix helpers
// ---------------------------------------------------------------------------

/** Allocate a `rows x cols` zero matrix. */
export function zerosMat(rows: number, cols: number): number[][] {
  return Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
}

/** Allocate an `n x n` identity matrix. */
export function eyeMat(n: number): number[][] {
  const out = zerosMat(n, n);
  for (let i = 0; i < n; i++) out[i][i] = 1;
  return out;
}

/** Deep-copy a 2D numeric matrix. */
export function cloneMat(A: readonly (readonly number[])[]): number[][] {
  return A.map((row) => row.slice());
}

/** Validate and copy a 1D vector of finite numbers. */
export function toFiniteVector(input: ControlVectorInput, name: string): number[] {
  if (input instanceof Float64Array) {
    const out = Array.from(input);
    for (let i = 0; i < out.length; i++) {
      if (!Number.isFinite(out[i])) {
        throw new RangeError(`${name}: vector contains non-finite value at index ${i}`);
      }
    }
    return out;
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${name}: expected a numeric array or Float64Array`);
  }
  const out = new Array<number>(input.length);
  for (let i = 0; i < input.length; i++) {
    const v = input[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${name}: expected numeric elements`);
    }
    if (!Number.isFinite(v)) {
      throw new RangeError(`${name}: vector contains non-finite value at index ${i}`);
    }
    out[i] = v;
  }
  return out;
}

/** Validate and convert a matrix input (nested array or MathTS Matrix) into finite `number[][]`. */
export function toFiniteMatrix(input: ControlMatrixInput, name: string): number[][] {
  if (typeof input !== 'object' || input === null) {
    throw new TypeError(`${name}: expected a 2D numeric array or Matrix`);
  }
  let raw: unknown;
  try {
    raw = nativeMatrixRows(input);
  } catch {
    throw new TypeError(`${name}: expected a 2D numeric array or Matrix`);
  }
  if (!Array.isArray(raw)) {
    throw new TypeError(`${name}: expected a 2D numeric array or Matrix`);
  }
  if (raw.length === 0) return [];
  const firstRow = raw[0];
  if (!Array.isArray(firstRow)) {
    throw new TypeError(`${name}: matrix rows must be arrays`);
  }
  const cols = firstRow.length;
  const out: number[][] = new Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    const row = raw[i];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new RangeError(`${name}: matrix rows must all have equal length`);
    }
    const copy = new Array<number>(cols);
    for (let j = 0; j < cols; j++) {
      const v = row[j];
      if (typeof v !== 'number') {
        throw new TypeError(`${name}: matrix entries must be numbers`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`${name}: matrix contains non-finite entry at (${i}, ${j})`);
      }
      copy[j] = v;
    }
    out[i] = copy;
  }
  return out;
}

/** Assert matrix `A` is square and return its dimension `n`. */
export function assertSquareMat(A: readonly (readonly number[])[], name: string): number {
  const n = A.length;
  for (let i = 0; i < n; i++) {
    if (A[i].length !== n) {
      throw notSquareError(`${name}: matrix must be square (got ${n}x${A[i].length})`);
    }
  }
  return n;
}

/** Transpose a `rows x cols` matrix (handling empty shapes cleanly). */
export function transposeMat(A: readonly (readonly number[])[], explicitCols?: number): number[][] {
  const rows = A.length;
  const cols = rows > 0 ? A[0].length : (explicitCols ?? 0);
  if (cols === 0) return [];
  const out = zerosMat(cols, rows);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      out[j][i] = A[i][j];
    }
  }
  return out;
}

/** Matrix addition `A + s * B`. */
export function addMat(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[],
  s = 1
): number[][] {
  const rows = A.length;
  if (rows === 0) return [];
  const cols = A[0].length;
  const out = zerosMat(rows, cols);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      out[i][j] = A[i][j] + s * B[i][j];
    }
  }
  return out;
}

/** Matrix subtraction `A - B`. */
export function subMat(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[]
): number[][] {
  return addMat(A, B, -1);
}

/** Scale a matrix by a scalar. */
export function scaleMat(A: readonly (readonly number[])[], s: number): number[][] {
  return A.map((row) => row.map((v) => v * s));
}

/** Negate a matrix. */
export function negMat(A: readonly (readonly number[])[]): number[][] {
  return scaleMat(A, -1);
}

/** Matrix multiplication handling zero-sized matrices cleanly. */
export function mulMat(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[],
  bColsFallback = 0
): number[][] {
  const r = A.length;
  if (r === 0) return [];
  const k = A[0].length;
  const c = B.length > 0 ? B[0].length : bColsFallback;
  if (k === 0 || c === 0) return zerosMat(r, c);
  return matMul(A as number[][], B as number[][]);
}

/** Matrix-vector product `A * x`. */
export function matVec(A: readonly (readonly number[])[], x: readonly number[]): number[] {
  const r = A.length;
  const out = new Array<number>(r).fill(0);
  for (let i = 0; i < r; i++) {
    const row = A[i];
    let s = 0;
    for (let j = 0; j < row.length; j++) {
      s += row[j] * x[j];
    }
    out[i] = s;
  }
  return out;
}

/** Block-diagonal concatenation of two matrices. */
export function blockDiagMat(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[]
): number[][] {
  const r1 = A.length;
  const c1 = r1 > 0 ? A[0].length : 0;
  const r2 = B.length;
  const c2 = r2 > 0 ? B[0].length : 0;
  const out = zerosMat(r1 + r2, c1 + c2);
  for (let i = 0; i < r1; i++) {
    for (let j = 0; j < c1; j++) out[i][j] = A[i][j];
  }
  for (let i = 0; i < r2; i++) {
    for (let j = 0; j < c2; j++) out[r1 + i][c1 + j] = B[i][j];
  }
  return out;
}

/** Horizontal concatenation `[A, B]` (same row count). */
export function hcatMat(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[]
): number[][] {
  const rows = Math.max(A.length, B.length);
  if (rows === 0) return [];
  const c1 = A.length > 0 ? A[0].length : 0;
  const c2 = B.length > 0 ? B[0].length : 0;
  const out = zerosMat(rows, c1 + c2);
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < c1; j++) out[i][j] = A[i][j];
  }
  for (let i = 0; i < B.length; i++) {
    for (let j = 0; j < c2; j++) out[i][c1 + j] = B[i][j];
  }
  return out;
}

/** Vertical concatenation `[A; B]` (same column count). */
export function vcatMat(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[]
): number[][] {
  return [...cloneMat(A), ...cloneMat(B)];
}

/** Frobenius norm of a matrix. */
export function frobeniusNorm(A: readonly (readonly number[])[]): number {
  let sum = 0;
  for (const row of A) {
    for (const v of row) sum += v * v;
  }
  return Math.sqrt(sum);
}

/** Symmetrize a square matrix `0.5 * (X + X^T)`. */
export function symmetrizeMat(X: readonly (readonly number[])[]): number[][] {
  const n = X.length;
  const out = zerosMat(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] = 0.5 * (X[i][j] + X[j][i]);
    }
  }
  return out;
}

/** Trace of a square matrix. */
export function traceMat(A: readonly (readonly number[])[]): number {
  let s = 0;
  for (let i = 0; i < A.length; i++) s += A[i][i];
  return s;
}

// ---------------------------------------------------------------------------
// Dense linear solver and matrix inverse (partial-pivoted Gaussian elimination)
// ---------------------------------------------------------------------------

/** Solve `A x = b` for dense square `A` using partial-pivoted Gaussian elimination. */
export function ctrlSolveLinearSystem(
  A: readonly (readonly number[])[],
  b: readonly number[],
  name = 'ctrlSolveLinearSystem'
): number[] {
  const n = A.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    let best = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > best) {
        best = val;
        piv = r;
      }
    }
    if (!(best > 1e-15)) {
      throw new RangeError(`${name}: matrix is singular or nearly singular`);
    }
    if (piv !== col) {
      const tmp = M[col];
      M[col] = M[piv];
      M[piv] = tmp;
    }
    const diag = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / diag;
      if (factor === 0) continue;
      M[r][col] = 0;
      for (let j = col + 1; j <= n; j++) {
        M[r][j] -= factor * M[col][j];
      }
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) sum -= M[i][j] * x[j];
    x[i] = sum / M[i][i];
  }
  return x;
}

/** Solve `A X = B` for multiple right-hand-side columns. */
export function solveMatrixSystem(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[],
  name = 'solveMatrixSystem'
): number[][] {
  const n = A.length;
  const cols = B.length > 0 ? B[0].length : 0;
  if (n === 0 || cols === 0) return zerosMat(n, cols);
  const M = A.map((row, i) => [...row, ...B[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    let best = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > best) {
        best = val;
        piv = r;
      }
    }
    if (!(best > 1e-15)) {
      throw new RangeError(`${name}: matrix is singular or nearly singular`);
    }
    if (piv !== col) {
      const tmp = M[col];
      M[col] = M[piv];
      M[piv] = tmp;
    }
    const diag = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / diag;
      if (factor === 0) continue;
      M[r][col] = 0;
      for (let j = col + 1; j < n + cols; j++) {
        M[r][j] -= factor * M[col][j];
      }
    }
  }
  const X = zerosMat(n, cols);
  for (let i = n - 1; i >= 0; i--) {
    for (let k = 0; k < cols; k++) {
      let sum = M[i][n + k];
      for (let j = i + 1; j < n; j++) sum -= M[i][j] * X[j][k];
      X[i][k] = sum / M[i][i];
    }
  }
  return X;
}

/** Invert a dense square matrix via partial-pivoted elimination. */
export function invertMatrix(A: readonly (readonly number[])[], name = 'invertMatrix'): number[][] {
  const n = A.length;
  if (n === 0) return [];
  return solveMatrixSystem(A, eyeMat(n), name);
}

/** Solve complex linear system `A X = B` (`n x n` complex `A`, `n x m` complex `B`). */
export function solveComplexMatrixSystem(
  A: readonly (readonly ComplexPoint[])[],
  B: readonly (readonly ComplexPoint[])[],
  name = 'solveComplexMatrixSystem'
): ComplexPoint[][] {
  const n = A.length;
  const cols = B.length > 0 ? B[0].length : 0;
  if (n === 0 || cols === 0) {
    return Array.from({ length: n }, () => Array.from({ length: cols }, () => ({ re: 0, im: 0 })));
  }
  const M: ComplexPoint[][] = A.map((row, i) => [
    ...row.map((c) => ({ re: c.re, im: c.im })),
    ...B[i].map((c) => ({ re: c.re, im: c.im })),
  ]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    let best = cAbs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = cAbs(M[r][col]);
      if (v > best) {
        best = v;
        piv = r;
      }
    }
    if (!(best > 1e-15)) {
      throw new RangeError(`${name}: complex matrix is singular`);
    }
    if (piv !== col) {
      const tmp = M[col];
      M[col] = M[piv];
      M[piv] = tmp;
    }
    const diag = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = ctrlCDiv(M[r][col], diag);
      if (factor.re === 0 && factor.im === 0) continue;
      M[r][col] = { re: 0, im: 0 };
      for (let j = col + 1; j < n + cols; j++) {
        M[r][j] = ctrlCSub(M[r][j], ctrlCMul(factor, M[col][j]));
      }
    }
  }
  const X: ComplexPoint[][] = Array.from({ length: n }, () =>
    Array.from({ length: cols }, () => ({ re: 0, im: 0 }))
  );
  for (let i = n - 1; i >= 0; i--) {
    for (let k = 0; k < cols; k++) {
      let sum = M[i][n + k];
      for (let j = i + 1; j < n; j++) {
        sum = ctrlCSub(sum, ctrlCMul(M[i][j], X[j][k]));
      }
      X[i][k] = ctrlCDiv(sum, M[i][i]);
    }
  }
  return X;
}

// ---------------------------------------------------------------------------
// Adapters to @danielsimonjr/mathts-matrix decompositions
// ---------------------------------------------------------------------------

/** Matrix exponential via Padé-13 scaling-and-squaring (`@danielsimonjr/mathts-matrix`). */
export function matrixExp(M: readonly (readonly number[])[]): number[][] {
  const n = M.length;
  if (n === 0) return [];
  if (n === 1) return [[Math.exp(M[0][0])]];
  const res = matrixExpm(DenseMatrix.fromArray(cloneMat(M)));
  return res.toArray();
}

/** Eigenvalues of a real square matrix via `@danielsimonjr/mathts-matrix`. */
export function matrixEigvals(A: readonly (readonly number[])[]): ComplexPoint[] {
  const n = A.length;
  if (n === 0) return [];
  if (n === 1) return [{ re: A[0][0], im: 0 }];
  const vals = eigvals(cloneMat(A));
  return sortComplexPoints(vals.map((v) => cleanComplex({ re: v.re, im: v.im })));
}

/** Eigendecomposition of a real square matrix via `@danielsimonjr/mathts-matrix`. */
export function matrixEig(A: readonly (readonly number[])[]) {
  return eig(cloneMat(A));
}

/** Singular value decomposition via `@danielsimonjr/mathts-matrix`. */
export function matrixSvd(A: readonly (readonly number[])[], fullMatrices = false) {
  return svd(cloneMat(A), { fullMatrices });
}

/** Singular values of a real matrix via `@danielsimonjr/mathts-matrix`. */
export function matrixSingularValues(A: readonly (readonly number[])[]): number[] {
  if (A.length === 0 || A[0].length === 0) return [];
  return singularValues(cloneMat(A));
}

/** Singular values of a complex `p x m` matrix via realified Hermitian embedding `[[Re, -Im], [Im, Re]]`. */
export function complexMaxSingularValue(H: readonly (readonly ComplexPoint[])[]): number {
  const p = H.length;
  if (p === 0) return 0;
  const m = H[0].length;
  if (m === 0) return 0;
  if (p === 1 && m === 1) return cAbs(H[0][0]);
  // Realified matrix R = [[Re(H), -Im(H)], [Im(H), Re(H)]] has identical singular values (each doubled).
  const R = zerosMat(2 * p, 2 * m);
  for (let i = 0; i < p; i++) {
    for (let j = 0; j < m; j++) {
      R[i][j] = H[i][j].re;
      R[i][m + j] = -H[i][j].im;
      R[p + i][j] = H[i][j].im;
      R[p + i][m + j] = H[i][j].re;
    }
  }
  const s = singularValues(R);
  return s.length > 0 ? s[0] : 0;
}

/** Full or reduced QR decomposition via `@danielsimonjr/mathts-matrix`. */
export function matrixQr(
  A: readonly (readonly number[])[],
  mode: 'reduced' | 'full' = 'reduced'
): { Q: number[][]; R: number[][] } {
  const res = qr(DenseMatrix.fromArray(cloneMat(A)), { mode });
  return { Q: res.Q.toArray(), R: res.R.toArray() };
}

/** Numerical rank of a matrix via singular values. */
export function matrixRankTol(A: readonly (readonly number[])[], tol?: number): number {
  if (A.length === 0 || A[0].length === 0) return 0;
  const s = matrixSingularValues(A);
  if (s.length === 0 || s[0] === 0) return 0;
  const eps = 2.220446049250313e-16;
  const threshold = tol ?? Math.max(A.length, A[0].length) * eps * s[0];
  let rank = 0;
  for (const sv of s) {
    if (sv > threshold) rank++;
  }
  return rank;
}

/**
 * Solve the continuous-time Lyapunov equation `A X + X A^T + Q = 0` for `X`
 * using the Bartels-Stewart algorithm over the real Schur decomposition of `A`.
 *
 * Matches `scipy.linalg.solve_continuous_lyapunov(A, -Q)` (MATLAB `lyap(A, Q)`).
 */
export function solveContinuousLyapunov(
  A: readonly (readonly number[])[],
  Q: readonly (readonly number[])[]
): number[][] {
  const n = A.length;
  if (n === 0) return [];
  if (n === 1) {
    if (Math.abs(A[0][0]) < 1e-15) {
      throw new RangeError('solveContinuousLyapunov: singular Lyapunov operator (eigenvalue 0)');
    }
    return [[-Q[0][0] / (2 * A[0][0])]];
  }

  // Real Schur: A = U * T * U^T, so T * Y + Y * T^T = F where Y = U^T X U, F = -U^T Q U.
  const { Q: UMat, T: TMat } = matrixSchur(DenseMatrix.fromArray(cloneMat(A)));
  const U = UMat.toArray();
  const T = TMat.toArray();
  const Ut = transposeMat(U);
  const F = negMat(mulMat(mulMat(Ut, Q), U));

  // Identify 1x1 and 2x2 quasi-triangular diagonal blocks of T.
  const blocks: { start: number; size: 1 | 2 }[] = [];
  let idx = 0;
  while (idx < n) {
    if (
      idx + 1 < n &&
      Math.abs(T[idx + 1][idx]) >
        1e-13 * (Math.abs(T[idx][idx]) + Math.abs(T[idx + 1][idx + 1]) + 1)
    ) {
      blocks.push({ start: idx, size: 2 });
      idx += 2;
    } else {
      blocks.push({ start: idx, size: 1 });
      idx += 1;
    }
  }

  const Y = zerosMat(n, n);
  const nb = blocks.length;

  // Back-substitute block-columns l = nb-1..0, block-rows k = nb-1..0:
  //   T_{kk} Y_{kl} + Y_{kl} T_{ll}^T = F_{kl} - sum_{j>k} T_{kj} Y_{jl} - sum_{i>l} Y_{ki} T_{li}^T
  for (let lIdx = nb - 1; lIdx >= 0; lIdx--) {
    const bl = blocks[lIdx];
    for (let kIdx = nb - 1; kIdx >= 0; kIdx--) {
      const bk = blocks[kIdx];
      const r = bk.size;
      const c = bl.size;
      const rhs = new Array<number>(r * c).fill(0);

      for (let i = 0; i < r; i++) {
        for (let j = 0; j < c; j++) {
          let val = F[bk.start + i][bl.start + j];
          for (let p = bk.start + r; p < n; p++) {
            val -= T[bk.start + i][p] * Y[p][bl.start + j];
          }
          for (let q = bl.start + c; q < n; q++) {
            val -= Y[bk.start + i][q] * T[bl.start + j][q];
          }
          rhs[i * c + j] = val;
        }
      }

      // Build small (r*c) x (r*c) Kronecker operator: (T_kk (x) I_c + I_r (x) T_ll) vec_row(Y_kl) = rhs.
      const dim = r * c;
      const op = zerosMat(dim, dim);
      for (let i = 0; i < r; i++) {
        for (let j = 0; j < c; j++) {
          const row = i * c + j;
          for (let p = 0; p < r; p++) {
            op[row][p * c + j] += T[bk.start + i][bk.start + p];
          }
          for (let q = 0; q < c; q++) {
            op[row][i * c + q] += T[bl.start + j][bl.start + q];
          }
        }
      }

      const sol = ctrlSolveLinearSystem(op, rhs, 'solveContinuousLyapunov');
      for (let i = 0; i < r; i++) {
        for (let j = 0; j < c; j++) {
          Y[bk.start + i][bl.start + j] = sol[i * c + j];
        }
      }
    }
  }

  return symmetrizeMat(mulMat(mulMat(U, Y), Ut));
}

// ---------------------------------------------------------------------------
// Polynomial helpers (descending powers of s or z: [c_n, c_{n-1}, ..., c_0])
// ---------------------------------------------------------------------------

/** Trim leading zeros (within `tol`), keeping at least one element `[0]`. */
export function trimPoly(p: readonly number[], tol = 0): number[] {
  if (p.length === 0) return [0];
  let k = 0;
  while (k < p.length - 1 && Math.abs(p[k]) <= tol) k++;
  return p.slice(k);
}

/** Add two descending-power polynomials. */
export function ctrlPolyAdd(a: readonly number[], b: readonly number[]): number[] {
  const len = Math.max(a.length, b.length);
  const out = new Array<number>(len).fill(0);
  const offA = len - a.length;
  const offB = len - b.length;
  for (let i = 0; i < a.length; i++) out[offA + i] += a[i];
  for (let i = 0; i < b.length; i++) out[offB + i] += b[i];
  return trimPoly(out);
}

/** Subtract two descending-power polynomials `a - b`. */
export function ctrlPolySub(a: readonly number[], b: readonly number[]): number[] {
  return ctrlPolyAdd(
    a,
    b.map((v) => -v)
  );
}

/** Scale a polynomial by a scalar. */
export function ctrlPolyScale(a: readonly number[], s: number): number[] {
  if (s === 0) return [0];
  return trimPoly(a.map((v) => v * s));
}

/** Multiply two descending-power real polynomials. */
export function ctrlPolyMul(a: readonly number[], b: readonly number[]): number[] {
  if (a.length === 0 || b.length === 0) return [0];
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    const ai = a[i];
    if (ai === 0) continue;
    for (let j = 0; j < b.length; j++) {
      out[i + j] += ai * b[j];
    }
  }
  return trimPoly(out);
}

/** Evaluate a real descending-power polynomial at a complex point `z` via Horner's method. */
export function polyEvalComplex(p: readonly number[], z: ComplexPoint): ComplexPoint {
  let re = 0;
  let im = 0;
  for (let i = 0; i < p.length; i++) {
    const nextRe = re * z.re - im * z.im + p[i];
    const nextIm = re * z.im + im * z.re;
    re = nextRe;
    im = nextIm;
  }
  return { re, im };
}

/** Evaluate a real descending-power polynomial at a real scalar `x`. */
export function polyEvalReal(p: readonly number[], x: number): number {
  let acc = 0;
  for (let i = 0; i < p.length; i++) acc = acc * x + p[i];
  return acc;
}

/**
 * Expand monic polynomial `prod_i (s - roots[i])` from complex roots.
 * Returns real coefficients when roots are self-conjugate (throws if imaginary residual exceeds `tol`).
 */
export function polyFromRootsReal(
  roots: readonly ComplexPoint[],
  name = 'polyFromRootsReal',
  tol = 1e-8
): number[] {
  let poly: ComplexPoint[] = [{ re: 1, im: 0 }];
  for (const r of roots) {
    const next: ComplexPoint[] = new Array(poly.length + 1);
    next[0] = { re: poly[0].re, im: poly[0].im };
    for (let i = 1; i < poly.length; i++) {
      next[i] = ctrlCSub(poly[i], ctrlCMul(r, poly[i - 1]));
    }
    next[poly.length] = ctrlCMul({ re: -r.re, im: -r.im }, poly[poly.length - 1]);
    poly = next;
  }
  const scale = poly.reduce((m, c) => Math.max(m, cAbs(c)), 1);
  const out = new Array<number>(poly.length);
  for (let i = 0; i < poly.length; i++) {
    if (Math.abs(poly[i].im) > tol * scale) {
      throw new RangeError(
        `${name}: complex roots must appear in conjugate pairs to form a real polynomial`
      );
    }
    out[i] = poly[i].re;
  }
  return out;
}

/**
 * Compute all roots of a real polynomial (descending powers) via companion-matrix
 * eigenvalues (defending against leading and trailing zeros).
 */
export function polyRootsReal(coeffs: readonly number[]): ComplexPoint[] {
  const c = trimPoly(coeffs);
  if (c.length <= 1) return [];
  // Peel trailing zeros (roots at 0).
  let end = c.length - 1;
  let zeroCount = 0;
  while (end > 0 && c[end] === 0) {
    zeroCount++;
    end--;
  }
  const roots: ComplexPoint[] = [];
  for (let i = 0; i < zeroCount; i++) roots.push({ re: 0, im: 0 });
  const trimmed = c.slice(0, end + 1);
  const deg = trimmed.length - 1;
  if (deg === 0) return sortComplexPoints(roots);
  if (deg === 1) {
    roots.push({ re: -trimmed[1] / trimmed[0], im: 0 });
    return sortComplexPoints(roots);
  }
  if (deg === 2) {
    const a = trimmed[0];
    const b = trimmed[1];
    const d = trimmed[2];
    const disc = b * b - 4 * a * d;
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      roots.push({ re: (-b - s) / (2 * a), im: 0 }, { re: (-b + s) / (2 * a), im: 0 });
    } else {
      const s = Math.sqrt(-disc);
      roots.push({ re: -b / (2 * a), im: -s / (2 * a) }, { re: -b / (2 * a), im: s / (2 * a) });
    }
    return sortComplexPoints(roots);
  }
  const lead = trimmed[0];
  const comp = zerosMat(deg, deg);
  for (let j = 0; j < deg; j++) {
    comp[0][j] = -trimmed[j + 1] / lead;
  }
  for (let i = 1; i < deg; i++) {
    comp[i][i - 1] = 1;
  }
  const eigRoots = matrixEigvals(comp);
  for (const r of eigRoots) roots.push(r);
  return sortComplexPoints(roots);
}

/**
 * Compute characteristic polynomial `det(s I - A)` using eigenvalues (real monic polynomial)
 * or Faddeev-LeVerrier fallback for tiny matrices.
 */
export function charPolyFromMatrix(A: readonly (readonly number[])[]): number[] {
  const n = A.length;
  if (n === 0) return [1];
  if (n === 1) return [1, -A[0][0]];
  const vals = matrixEigvals(A);
  return polyFromRootsReal(vals, 'charPolyFromMatrix', 1e-6);
}
