/**
 * Packed LU Factorization, Plane Rotations & QR Rank-1/Insert/Delete Updates (#1703)
 *
 * Implements:
 * - {@link luFactor} / {@link lu_factor} — SciPy/LAPACK `dgetrf` packed `(lu, piv)` factorization
 * - {@link planerot} — MATLAB Givens plane rotation `[G, y] = planerot(x)`
 * - {@link qrUpdate} / {@link qrupdate} / {@link qr_update} — rank-1 / rank-p QR update `A + u vᵀ`
 * - {@link qrInsert} / {@link qrinsert} / {@link qr_insert} — row or column QR insertion
 * - {@link qrDelete} / {@link qrdelete} / {@link qr_delete} — row or column QR deletion
 *
 * @packageDocumentation
 */

import { decompositionInputToNestedArray } from '../as-packed.js';
import type { LinalgMatrixInput } from './cholesky-ext.js';

/** Result of {@link luFactor} (LAPACK `dgetrf` / SciPy `scipy.linalg.lu_factor` format). */
export interface LuFactorResult {
  /**
   * Packed `m × n` factor matrix: `U` on and above the diagonal, strictly lower
   * triangle of unit-diagonal `L` below the diagonal.
   */
  lu: number[][];
  /**
   * 0-based pivot indices of length `min(m, n)`: at step `k`, row `k` was swapped
   * with row `piv[k]` (exact LAPACK/SciPy convention).
   */
  piv: number[];
}

/** Options for {@link luFactor}. */
export interface LuFactorOptions {
  /** When `true` (default), reject `NaN` or `±Infinity` entries with a `RangeError`. */
  checkFinite?: boolean;
}

/** Result of {@link planerot} (MATLAB `[G, y] = planerot(x)`). */
export interface PlanerotResult {
  /** 2×2 orthogonal Givens rotation matrix `G` such that `G · x = y`. */
  G: [[number, number], [number, number]];
  /** Rotated 2-element vector `[r, 0]` where `r = hypot(x[0], x[1])` (or `[x[0], 0]` when `x[1] === 0`). */
  y: [number, number];
}

/** Result of QR update / insert / delete operations. */
export interface QrUpdateResult {
  /** Updated orthonormal `Q` factor. */
  Q: number[][];
  /** Updated upper-triangular `R` factor. */
  R: number[][];
}

/** Axis selector for {@link qrInsert} and {@link qrDelete}. */
export type QrWhich = 'row' | 'col';

/**
 * Compute the packed LU factorization with partial pivoting (LAPACK `dgetrf` / SciPy `lu_factor`).
 *
 * Works for square and rectangular `m × n` matrices and does not throw on singular pivots
 * (matching SciPy `scipy.linalg.lu_factor`).
 *
 * @param A - Real `m × n` matrix.
 * @param options - Optional `{ checkFinite?: boolean }`.
 * @returns `{ lu, piv }` in packed LAPACK format.
 */
export function luFactor(A: LinalgMatrixInput, options: LuFactorOptions = {}): LuFactorResult {
  const checkFinite = options.checkFinite ?? true;
  const rows = decompositionInputToNestedArray(A);
  const m = rows.length;
  const n = m > 0 ? rows[0].length : 0;
  for (let i = 0; i < m; i++) {
    if (rows[i].length !== n) {
      throw new TypeError('luFactor: matrix must be rectangular');
    }
    if (checkFinite) {
      for (let j = 0; j < n; j++) {
        if (!Number.isFinite(rows[i][j])) {
          throw new RangeError(`luFactor: non-finite entry at (${i}, ${j})`);
        }
      }
    }
  }

  const W: number[][] = rows.map((r) => r.slice());
  const kMax = Math.min(m, n);
  const piv = new Array<number>(kMax);

  for (let k = 0; k < kMax; k++) {
    let pivotRow = k;
    let pivotVal = Math.abs(W[k][k]);
    for (let i = k + 1; i < m; i++) {
      const v = Math.abs(W[i][k]);
      if (v > pivotVal) {
        pivotVal = v;
        pivotRow = i;
      }
    }
    piv[k] = pivotRow;
    if (pivotRow !== k) {
      const tmp = W[k];
      W[k] = W[pivotRow];
      W[pivotRow] = tmp;
    }
    const diag = W[k][k];
    if (diag !== 0) {
      for (let i = k + 1; i < m; i++) {
        const mult = W[i][k] / diag;
        W[i][k] = mult;
        for (let j = k + 1; j < n; j++) {
          W[i][j] -= mult * W[k][j];
        }
      }
    }
  }

  return { lu: W, piv };
}

/** SciPy snake_case alias of {@link luFactor}. */
export const lu_factor = luFactor;

/**
 * Compute a 2×2 Givens plane rotation `G` that zeroes the second component of a 2-vector `x`
 * (MATLAB `[G, y] = planerot(x)`).
 *
 * Satisfies `G · x = y` with `y[1] === 0` and `Gᵀ · G = I₂`.
 *
 * @param x - Two-element real vector `[x0, x1]`.
 * @returns `{ G, y }`.
 * @throws RangeError if `x.length !== 2` or entries are non-finite.
 */
export function planerot(x: readonly number[] | Float64Array): PlanerotResult {
  if (x.length !== 2) {
    throw new RangeError(`planerot: expected a 2-element vector (got length ${x.length})`);
  }
  const x0 = x[0];
  const x1 = x[1];
  if (!Number.isFinite(x0) || !Number.isFinite(x1)) {
    throw new RangeError('planerot: input vector must contain finite numbers');
  }
  if (x1 === 0) {
    return {
      G: [
        [1, 0],
        [0, 1],
      ],
      y: [x0, 0],
    };
  }
  const r = Math.hypot(x0, x1);
  const c = x0 / r;
  const s = x1 / r;
  return {
    G: [
      [c, s],
      [-s, c],
    ],
    y: [r, 0],
  };
}

/** Compute Givens rotation `(c, s)` such that `[[c, s], [-s, c]] * [a, b]^T = [r, 0]^T`. */
function givensCS(a: number, b: number): { c: number; s: number } {
  if (b === 0) return { c: 1, s: 0 };
  if (a === 0) return { c: 0, s: b >= 0 ? 1 : -1 };
  const r = Math.hypot(a, b);
  return { c: a / r, s: b / r };
}

/** Apply `[[c, s], [-s, c]]` from the left to rows `(i, k)` of `M` across columns `[colStart, cols)`. */
function rotRows(M: number[][], i: number, k: number, c: number, s: number, colStart = 0): void {
  const rowI = M[i];
  const rowK = M[k];
  const cols = rowI.length;
  for (let j = colStart; j < cols; j++) {
    const a = rowI[j];
    const b = rowK[j];
    rowI[j] = c * a + s * b;
    rowK[j] = -s * a + c * b;
  }
}

/** Apply `[[c, -s], [s, c]]` (the transpose of `rotRows`) from the right to columns `(i, k)` of `Q`. */
function rotCols(Q: number[][], i: number, k: number, c: number, s: number): void {
  const rows = Q.length;
  for (let r = 0; r < rows; r++) {
    const row = Q[r];
    const a = row[i];
    const b = row[k];
    row[i] = c * a + s * b;
    row[k] = -s * a + c * b;
  }
}

/** Validate Q (m × kQ) and R (kQ × n) shapes and return fresh mutable copies. */
function cloneQR(
  fnName: string,
  QInput: LinalgMatrixInput,
  RInput: LinalgMatrixInput
): { Q: number[][]; R: number[][]; m: number; kQ: number; n: number } {
  const Q = decompositionInputToNestedArray(QInput).map((r) => r.slice());
  const R = decompositionInputToNestedArray(RInput).map((r) => r.slice());
  const m = Q.length;
  const kQ = m > 0 ? Q[0].length : 0;
  const rRows = R.length;
  const n = rRows > 0 ? R[0].length : 0;
  if (rRows !== kQ) {
    throw new RangeError(`${fnName}: Q column count (${kQ}) must match R row count (${rRows})`);
  }
  if (kQ > m) {
    throw new RangeError(`${fnName}: Q cannot have more columns (${kQ}) than rows (${m})`);
  }
  return { Q, R, m, kQ, n };
}

/**
 * Single rank-1 QR update `Q R + u vᵀ -> Q1 R1` in place on `Q` (`m × kQ`) and `R` (`kQ × n`).
 * Supports both complete (`kQ === m`) and economy (`kQ < m`) QR factorizations!
 */
function qrUpdateRank1InPlace(
  Q: number[][],
  R: number[][],
  u: readonly number[],
  v: readonly number[]
): void {
  const m = Q.length;
  const kQ = Q[0].length;
  const n = R[0].length;

  // w = Q^T u (length kQ)
  const w = new Array<number>(kQ).fill(0);
  for (let j = 0; j < kQ; j++) {
    let s = 0;
    for (let i = 0; i < m; i++) s += Q[i][j] * u[i];
    w[j] = s;
  }

  // Economy QR: check residual u_perp = u - Q w (orthogonal to Q's column space).
  // If non-zero and kQ < m, we temporarily work in an extended (kQ + 1) subspace or
  // note that economy QR of an m x n matrix (m > n, kQ = n) preserves m x n shape by
  // rotating the extra component back into the n columns (Golub & Van Loan §12.5.1)!
  let useExtra = false;
  let extraNorm = 0;
  let uPerp: number[] | null = null;
  if (kQ < m) {
    uPerp = new Array<number>(m);
    for (let i = 0; i < m; i++) {
      let qwi = 0;
      for (let j = 0; j < kQ; j++) qwi += Q[i][j] * w[j];
      uPerp[i] = u[i] - qwi;
    }
    // Re-orthogonalize once for full machine precision
    for (let j = 0; j < kQ; j++) {
      let corr = 0;
      for (let i = 0; i < m; i++) corr += Q[i][j] * uPerp[i];
      w[j] += corr;
      for (let i = 0; i < m; i++) uPerp[i] -= corr * Q[i][j];
    }
    let ss = 0;
    for (let i = 0; i < m; i++) ss += uPerp[i] * uPerp[i];
    extraNorm = Math.sqrt(ss);
    if (extraNorm > 0) {
      useExtra = true;
      for (let i = 0; i < m; i++) Q[i].push(uPerp[i] / extraNorm);
      R.push(new Array<number>(n).fill(0));
      w.push(extraNorm);
    }
  }

  const p = w.length; // kQ (or kQ + 1 when economy residual is nonzero)

  // Step 1: Sweep Givens rotations bottom-up to concentrate w into w[0], turning R into upper Hessenberg.
  for (let i = p - 1; i >= 1; i--) {
    const { c, s } = givensCS(w[i - 1], w[i]);
    w[i - 1] = c * w[i - 1] + s * w[i];
    w[i] = 0;
    rotRows(R, i - 1, i, c, s, Math.max(0, i - 1));
    rotCols(Q, i - 1, i, c, s);
  }

  // Step 2: Add w[0] * v^T to row 0 of R (now R is upper Hessenberg!).
  for (let j = 0; j < n; j++) {
    R[0][j] += w[0] * v[j];
  }

  // Step 3: Sweep Givens rotations top-down to zero the subdiagonal of Hessenberg R.
  const limit = Math.min(p - 1, n);
  for (let i = 0; i < limit; i++) {
    const { c, s } = givensCS(R[i][i], R[i + 1][i]);
    rotRows(R, i, i + 1, c, s, i);
    R[i + 1][i] = 0;
    rotCols(Q, i, i + 1, c, s);
  }

  // Drop the temporary (kQ + 1)-th column/row (whose row in R is now identically zero!)
  if (useExtra) {
    for (let i = 0; i < m; i++) Q[i].pop();
    R.pop();
  }
}

/**
 * Rank-1 (or rank-p) QR factorization update (SciPy `qr_update` / MATLAB `qrupdate`).
 *
 * Given `A = Q · R`, computes `Q1, R1` such that `Q1 · R1 = A + u · vᵀ` where `u` is an `m`-vector
 * (or `m × p` matrix) and `v` is an `n`-vector (or `n × p` matrix). Supports both full (`m × m`)
 * and economy (`m × k`) QR factorizations.
 *
 * @param Q - Orthonormal factor (`m × kQ`).
 * @param R - Upper-triangular factor (`kQ × n`).
 * @param u - Left update vector (length `m`) or matrix (`m × p`).
 * @param v - Right update vector (length `n`) or matrix (`n × p`).
 * @returns Updated `{ Q, R }`.
 */
export function qrUpdate(
  Q: LinalgMatrixInput,
  R: LinalgMatrixInput,
  u: readonly number[] | Float64Array | readonly (readonly number[])[],
  v: readonly number[] | Float64Array | readonly (readonly number[])[]
): QrUpdateResult {
  const { Q: qMat, R: rMat, m, n } = cloneQR('qrUpdate', Q, R);
  if (m === 0 || n === 0) return { Q: qMat, R: rMat };

  const uIs2D = Array.isArray(u) && u.length > 0 && Array.isArray(u[0]);
  const vIs2D = Array.isArray(v) && v.length > 0 && Array.isArray(v[0]);
  if (uIs2D !== vIs2D) {
    throw new TypeError('qrUpdate: u and v must both be 1-D vectors or both be 2-D matrices');
  }

  if (!uIs2D) {
    const uVec = Array.from(u as ArrayLike<number>);
    const vVec = Array.from(v as ArrayLike<number>);
    if (uVec.length !== m) {
      throw new RangeError(`qrUpdate: u length (${uVec.length}) must match Q rows (${m})`);
    }
    if (vVec.length !== n) {
      throw new RangeError(`qrUpdate: v length (${vVec.length}) must match R cols (${n})`);
    }
    qrUpdateRank1InPlace(qMat, rMat, uVec, vVec);
    return { Q: qMat, R: rMat };
  }

  const uMat = u as readonly (readonly number[])[];
  const vMat = v as readonly (readonly number[])[];
  if (uMat.length !== m || vMat.length !== n) {
    throw new RangeError('qrUpdate: u/v row dimensions do not match Q/R');
  }
  const p = uMat[0].length;
  if (vMat[0].length !== p) {
    throw new RangeError(`qrUpdate: u cols (${p}) must match v cols (${vMat[0].length})`);
  }
  for (let col = 0; col < p; col++) {
    const uCol = uMat.map((row) => row[col]);
    const vCol = vMat.map((row) => row[col]);
    qrUpdateRank1InPlace(qMat, rMat, uCol, vCol);
  }
  return { Q: qMat, R: rMat };
}

/** MATLAB alias of {@link qrUpdate}. */
export const qrupdate = qrUpdate;
/** SciPy snake_case alias of {@link qrUpdate}. */
export const qr_update = qrUpdate;

/**
 * Insert one or more rows or columns into an existing QR factorization `A = Q · R`
 * (SciPy `qr_insert(Q, R, u, k, which='row')` / MATLAB `qrinsert`).
 *
 * @param Q - Orthonormal factor (`m × kQ`).
 * @param R - Upper-triangular factor (`kQ × n`).
 * @param u - Row/column vector (or 2-D block of rows/columns) to insert.
 * @param k - 0-based insertion index (`0 <= k <= m` for `'row'`, `0 <= k <= n` for `'col'`).
 * @param which - `'row'` (default, matching SciPy) or `'col'`.
 * @returns Updated `{ Q, R }`.
 */
export function qrInsert(
  Q: LinalgMatrixInput,
  R: LinalgMatrixInput,
  u: readonly number[] | Float64Array | readonly (readonly number[])[],
  k: number,
  which: QrWhich = 'row'
): QrUpdateResult {
  if (which !== 'row' && which !== 'col') {
    throw new TypeError(`qrInsert: which must be 'row' or 'col' (got "${String(which)}")`);
  }
  if (!Number.isInteger(k) || k < 0) {
    throw new RangeError(`qrInsert: index k must be a non-negative integer (got ${k})`);
  }
  const { Q: qMat, R: rMat, m, kQ, n } = cloneQR('qrInsert', Q, R);
  const uIs2D = Array.isArray(u) && u.length > 0 && Array.isArray(u[0]);

  if (which === 'row') {
    if (k > m) {
      throw new RangeError(`qrInsert: row index k=${k} out of bounds for ${m} rows`);
    }
    const newRows: number[][] = uIs2D
      ? (u as readonly (readonly number[])[]).map((r) => r.slice())
      : [Array.from(u as ArrayLike<number>)];
    const p = newRows.length;
    for (const row of newRows) {
      if (row.length !== n) {
        throw new RangeError(
          `qrInsert: inserted row length (${row.length}) must match R cols (${n})`
        );
      }
    }

    // Augment Q with p identity columns & rows at position k, and append rows to R.
    const fullMode = kQ === m;
    const mNew = m + p;
    const kNew = fullMode ? mNew : kQ + p;
    const Qnew: number[][] = Array.from({ length: mNew }, () => new Array<number>(kNew).fill(0));
    // Place old Q rows 0..k-1 at 0..k-1, and old Q rows k..m-1 at k+p..m+p-1
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < kQ; j++) Qnew[i][j] = qMat[i][j];
    }
    for (let i = k; i < m; i++) {
      for (let j = 0; j < kQ; j++) Qnew[i + p][j] = qMat[i][j];
    }
    for (let r = 0; r < p; r++) {
      Qnew[k + r][kQ + r] = 1;
    }

    const Rnew: number[][] = [...rMat.map((r) => r.slice()), ...newRows.map((r) => r.slice())];

    // Zero each newly appended row (at indices kQ..kQ+p-1) column by column using Givens rotations!
    for (let r = 0; r < p; r++) {
      const targetRow = kQ + r;
      const colLim = Math.min(kQ + r, n);
      for (let j = 0; j < colLim; j++) {
        if (Rnew[targetRow][j] === 0) continue;
        const { c, s } = givensCS(Rnew[j][j], Rnew[targetRow][j]);
        rotRows(Rnew, j, targetRow, c, s, j);
        Rnew[targetRow][j] = 0;
        rotCols(Qnew, j, targetRow, c, s);
      }
    }

    // If original was economy (kQ < m and kQ == n), trim trailing zero rows back to min(mNew, n)
    if (!fullMode && kNew > n) {
      const keep = Math.min(mNew, n);
      return {
        Q: Qnew.map((row) => row.slice(0, keep)),
        R: Rnew.slice(0, keep),
      };
    }
    return { Q: Qnew, R: Rnew };
  }

  // Column insertion: which === 'col'
  if (k > n) {
    throw new RangeError(`qrInsert: column index k=${k} out of bounds for ${n} cols`);
  }
  const newCols: number[][] = uIs2D
    ? Array.from({ length: (u as readonly (readonly number[])[])[0].length }, (_, col) =>
        (u as readonly (readonly number[])[]).map((row) => row[col])
      )
    : [Array.from(u as ArrayLike<number>)];
  for (const col of newCols) {
    if (col.length !== m) {
      throw new RangeError(
        `qrInsert: inserted col length (${col.length}) must match Q rows (${m})`
      );
    }
  }

  let curQ = qMat;
  let curR = rMat;
  let curK = k;
  for (const colVec of newCols) {
    const curKQ = curQ[0].length;
    const curN = curR[0].length;
    // Project colVec onto curQ: w = curQ^T * colVec
    const w = new Array<number>(curKQ).fill(0);
    for (let j = 0; j < curKQ; j++) {
      let s = 0;
      for (let i = 0; i < m; i++) s += curQ[i][j] * colVec[i];
      w[j] = s;
    }

    // Economy QR with curKQ < m: add orthogonal residual column to Q and zero row to R
    if (curKQ < m) {
      const rem = new Array<number>(m);
      for (let i = 0; i < m; i++) {
        let qwi = 0;
        for (let j = 0; j < curKQ; j++) qwi += curQ[i][j] * w[j];
        rem[i] = colVec[i] - qwi;
      }
      // Re-orthogonalize once
      for (let j = 0; j < curKQ; j++) {
        let corr = 0;
        for (let i = 0; i < m; i++) corr += curQ[i][j] * rem[i];
        w[j] += corr;
        for (let i = 0; i < m; i++) rem[i] -= corr * curQ[i][j];
      }
      let remNorm = 0;
      for (let i = 0; i < m; i++) remNorm += rem[i] * rem[i];
      remNorm = Math.sqrt(remNorm);

      let unitCol: number[];
      if (remNorm > 1e-14) {
        unitCol = rem.map((v) => v / remNorm);
      } else {
        // Pick an arbitrary unit vector orthogonal to curQ
        unitCol = new Array<number>(m).fill(0);
        for (let trial = 0; trial < m; trial++) {
          unitCol.fill(0);
          unitCol[trial] = 1;
          for (let pass = 0; pass < 2; pass++) {
            for (let j = 0; j < curKQ; j++) {
              let dot = 0;
              for (let i = 0; i < m; i++) dot += curQ[i][j] * unitCol[i];
              for (let i = 0; i < m; i++) unitCol[i] -= dot * curQ[i][j];
            }
          }
          let n2 = 0;
          for (let i = 0; i < m; i++) n2 += unitCol[i] * unitCol[i];
          const nrm = Math.sqrt(n2);
          if (nrm > 1e-12) {
            for (let i = 0; i < m; i++) unitCol[i] /= nrm;
            break;
          }
        }
        remNorm = 0;
      }
      for (let i = 0; i < m; i++) curQ[i].push(unitCol[i]);
      curR.push(new Array<number>(curN).fill(0));
      w.push(remNorm);
    }

    const rRows = curR.length;
    // Insert column w at position curK in curR
    for (let i = 0; i < rRows; i++) {
      curR[i].splice(curK, 0, w[i]);
    }
    // Sweep Givens rotations bottom-up to zero curR[curK+1..rRows-1][curK]
    for (let i = rRows - 1; i > curK; i--) {
      if (curR[i][curK] === 0) continue;
      const { c, s } = givensCS(curR[i - 1][curK], curR[i][curK]);
      rotRows(curR, i - 1, i, c, s, curK);
      curR[i][curK] = 0;
      rotCols(curQ, i - 1, i, c, s);
    }
    curK++;
  }

  return { Q: curQ, R: curR };
}

/** MATLAB alias of {@link qrInsert}. */
export const qrinsert = qrInsert;
/** SciPy snake_case alias of {@link qrInsert}. */
export const qr_insert = qrInsert;

/**
 * Delete `p` consecutive rows or columns starting at 0-based index `k` from an existing
 * QR factorization `A = Q · R` (SciPy `qr_delete(Q, R, k, p=1, which='row')` / MATLAB `qrdelete`).
 *
 * @param Q - Orthonormal factor (`m × kQ`).
 * @param R - Upper-triangular factor (`kQ × n`).
 * @param k - 0-based start index of rows/columns to delete.
 * @param p - Number of consecutive rows/columns to delete (default `1`).
 * @param which - `'row'` (default, matching SciPy) or `'col'`.
 * @returns Updated `{ Q, R }`.
 */
export function qrDelete(
  Q: LinalgMatrixInput,
  R: LinalgMatrixInput,
  k: number,
  p = 1,
  which: QrWhich = 'row'
): QrUpdateResult {
  if (which !== 'row' && which !== 'col') {
    throw new TypeError(`qrDelete: which must be 'row' or 'col' (got "${String(which)}")`);
  }
  if (!Number.isInteger(k) || k < 0 || !Number.isInteger(p) || p < 0) {
    throw new RangeError(`qrDelete: k (${k}) and p (${p}) must be non-negative integers`);
  }
  const { Q: qMat, R: rMat, m, kQ, n } = cloneQR('qrDelete', Q, R);
  if (p === 0) return { Q: qMat, R: rMat };

  if (which === 'col') {
    if (k + p > n) {
      throw new RangeError(`qrDelete: columns [${k}, ${k + p}) out of bounds for ${n} cols`);
    }
    // Remove columns k..k+p-1 from R
    for (let i = 0; i < kQ; i++) {
      rMat[i].splice(k, p);
    }
    const nNew = n - p;
    // Restore upper-triangular R by zeroing each subdiagonal below column j (for j = k..min(kQ-1, nNew)-1)
    for (let j = k; j < nNew; j++) {
      const maxRow = Math.min(kQ - 1, j + p);
      for (let i = maxRow; i > j; i--) {
        if (rMat[i][j] === 0) continue;
        const { c, s } = givensCS(rMat[i - 1][j], rMat[i][j]);
        rotRows(rMat, i - 1, i, c, s, j);
        rMat[i][j] = 0;
        rotCols(qMat, i - 1, i, c, s);
      }
    }
    // If input was economy (kQ < m), shrink Q/R width to min(m, nNew) when appropriate
    if (kQ < m && kQ > nNew) {
      return {
        Q: qMat.map((row) => row.slice(0, nNew)),
        R: rMat.slice(0, nNew),
      };
    }
    return { Q: qMat, R: rMat };
  }

  // Row deletion: which === 'row'
  if (k + p > m) {
    throw new RangeError(`qrDelete: rows [${k}, ${k + p}) out of bounds for ${m} rows`);
  }
  const wasEconomy = kQ < m;

  // For economy QR (kQ < m), extend Q to a full m × m orthogonal basis temporarily (or use
  // the exact row-downdate), then slice back to economy shape min(m - p, n) at the end.
  let workQ = qMat;
  let workR = rMat;
  if (wasEconomy) {
    workQ = qMat.map((r) => r.slice());
    const extraCols = m - kQ;
    for (let cIdx = 0; cIdx < extraCols; cIdx++) {
      const curCols = workQ[0].length;
      const vec = new Array<number>(m).fill(0);
      for (let trial = 0; trial < m; trial++) {
        vec.fill(0);
        vec[trial] = 1;
        for (let pass = 0; pass < 2; pass++) {
          for (let j = 0; j < curCols; j++) {
            let dot = 0;
            for (let i = 0; i < m; i++) dot += workQ[i][j] * vec[i];
            for (let i = 0; i < m; i++) vec[i] -= dot * workQ[i][j];
          }
        }
        let ss = 0;
        for (let i = 0; i < m; i++) ss += vec[i] * vec[i];
        const nrm = Math.sqrt(ss);
        if (nrm > 1e-12) {
          for (let i = 0; i < m; i++) workQ[i].push(vec[i] / nrm);
          break;
        }
      }
    }
    workR = [
      ...rMat.map((r) => r.slice()),
      ...Array.from({ length: extraCols }, () => new Array<number>(n).fill(0)),
    ];
  }

  // Delete one row at index k, repeated p times!
  for (let step = 0; step < p; step++) {
    const curM = workQ.length;
    const curCols = workQ[0].length;
    // Apply Givens rotations right-to-left on columns of Q (and rows of R) to concentrate
    // row k of Q into entry (k, 0), making Q[k, 1..curCols-1] = 0 and |Q[k, 0]| = 1!
    for (let j = curCols - 1; j >= 1; j--) {
      if (workQ[k][j] === 0) continue;
      const { c, s } = givensCS(workQ[k][j - 1], workQ[k][j]);
      rotCols(workQ, j - 1, j, c, s);
      workQ[k][j] = 0;
      rotRows(workR, j - 1, j, c, s, Math.max(0, j - 1));
    }
    // Now row k of Q is [±1, 0, ..., 0], so col 0 of Q is ±e_k.
    // Removing row k & col 0 from Q, and row 0 from R leaves Q1 (curM-1 x curM-1) orthogonal
    // and R1 (curM-1 x n) ALREADY upper triangular!
    workQ.splice(k, 1);
    for (let i = 0; i < curM - 1; i++) {
      workQ[i].shift();
    }
    workR.shift();
  }

  if (wasEconomy) {
    const mNew = m - p;
    const keep = Math.min(mNew, n);
    return {
      Q: workQ.map((row) => row.slice(0, keep)),
      R: workR.slice(0, keep),
    };
  }
  return { Q: workQ, R: workR };
}

/** MATLAB alias of {@link qrDelete}. */
export const qrdelete = qrDelete;
/** SciPy snake_case alias of {@link qrDelete}. */
export const qr_delete = qrDelete;
