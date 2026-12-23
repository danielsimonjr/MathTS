/**
 * Eigenvalues of symmetric tridiagonal, banded and Hermitian matrices (#1704): SciPy
 * `eigh_tridiagonal`, `eigvalsh_tridiagonal`, `eig_banded`, `eigvals_banded` and `pinvh`.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { symTridiagQL } from '../decompositions-1703/eigh-svd.js';
import {
  parseMatrix,
  parseRealVector,
  requireFiniteNumber,
  type ComplexOrRealMatrixInput,
  type ParsedMatrix,
} from '../special-matrices/matrix-input.js';

/** Which eigenvalues to return. */
export interface EigenSelection {
  /** `'a'` for all (the default), `'v'` for a range of values, `'i'` for a range of indices. */
  select?: 'a' | 'v' | 'i';
  /**
   * `[min, max]`: for `'v'`, the eigenvalues in the half-open interval `(min, max]`; for `'i'`, the
   * eigenvalues with the indices `min` to `max` inclusive, from 0 in ascending order.
   */
  selectRange?: readonly [number, number];
}

/** Options of {@link eighTridiagonal}. */
export interface EighTridiagonalOptions extends EigenSelection {
  /** Return only the eigenvalues. */
  eigvalsOnly?: boolean;
}

/** Options of {@link eigvalsBanded}. */
export interface EigvalsBandedOptions extends EigenSelection {
  /** Whether the band storage holds the lower diagonals. Default `false`: the upper ones. */
  lower?: boolean;
}

/** Options of {@link eigBanded}. */
export interface EigBandedOptions extends EigvalsBandedOptions {
  /** Return only the eigenvalues. */
  eigvalsOnly?: boolean;
}

/** Eigenvalues in ascending order, with real orthonormal eigenvectors as columns. */
export interface TridiagonalEigenResult {
  /** The selected eigenvalues, ascending. */
  values: number[];
  /** `n × k` matrix; column `j` is the unit eigenvector of `values[j]`. */
  vectors: number[][];
}

/** Eigenvalues in ascending order, with orthonormal eigenvectors as columns. */
export interface BandedEigenResult {
  /** The selected eigenvalues, ascending. */
  values: number[];
  /** `n × k` matrix; column `j` is the unit eigenvector of `values[j]`. `Complex` for a complex band. */
  vectors: number[][] | Complex[][];
}

/** The positions of the selected eigenvalues in an ascending list. */
function selected(fn: string, values: readonly number[], options: EigenSelection): number[] {
  const { select = 'a', selectRange } = options;
  const all = values.map((_, i) => i);
  if (select === 'a') return all;
  if (select !== 'v' && select !== 'i') {
    throw new RangeError(`${fn}: select must be 'a', 'v' or 'i', got ${String(select)}`);
  }
  if (!Array.isArray(selectRange) || selectRange.length !== 2) {
    throw new TypeError(`${fn}: select '${select}' needs a selectRange of two numbers`);
  }
  const [lo, hi] = selectRange as readonly [number, number];
  if (typeof lo !== 'number' || typeof hi !== 'number' || !(lo <= hi)) {
    throw new RangeError(`${fn}: selectRange must hold two numbers in nondecreasing order`);
  }
  if (select === 'v') return all.filter((i) => values[i] > lo && values[i] <= hi);
  if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < 0 || hi >= values.length) {
    throw new RangeError(
      `${fn}: selectRange [${lo}, ${hi}] must hold indices from 0 to ${values.length - 1}`
    );
  }
  return all.slice(lo, hi + 1);
}

function identityRows(n: number): number[][] {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );
}

/** QL on a tridiagonal matrix, scaled so that no square overflows. */
function tridiagonalEigen(
  fn: string,
  d: Float64Array,
  e: Float64Array,
  Q: number[][],
  computeVectors: boolean
): { values: number[]; vectors: number[][] } {
  let scale = 0;
  for (const x of d) scale = Math.max(scale, Math.abs(x));
  for (const x of e) scale = Math.max(scale, Math.abs(x));
  if (scale === 0) scale = 1;
  const { values, vectors } = symTridiagQL(
    d.map((x) => x / scale),
    e.map((x) => x / scale),
    Q,
    computeVectors,
    fn
  );
  return { values: values.map((x) => x * scale), vectors };
}

/**
 * Eigenvalues and eigenvectors of a real symmetric tridiagonal matrix, from its two diagonals
 * (SciPy `eigh_tridiagonal`). The implicit QL method runs on the diagonals; the dense matrix is not
 * formed.
 *
 * @param d - The diagonal, length `n`.
 * @param e - The off-diagonal, length `n - 1`.
 * @param options - `{ eigvalsOnly, select, selectRange }`.
 * @returns `{ values, vectors }`, or the eigenvalues when `eigvalsOnly` is `true`.
 * @throws RangeError when the lengths do not fit or an entry is not finite.
 * @throws NumericError when the iteration does not converge.
 * @example
 * eighTridiagonal([2, 2], [1]).values // [1, 3]
 */
export function eighTridiagonal(
  d: ArrayLike<number>,
  e: ArrayLike<number>,
  options: EighTridiagonalOptions & { eigvalsOnly: true }
): number[];
export function eighTridiagonal(
  d: ArrayLike<number>,
  e: ArrayLike<number>,
  options?: EighTridiagonalOptions & { eigvalsOnly?: false }
): TridiagonalEigenResult;
export function eighTridiagonal(
  d: ArrayLike<number>,
  e: ArrayLike<number>,
  options: EighTridiagonalOptions = {}
): number[] | TridiagonalEigenResult {
  return solveTridiagonal('eighTridiagonal', d, e, options, options.eigvalsOnly === true);
}

function solveTridiagonal(
  fn: string,
  d: ArrayLike<number>,
  e: ArrayLike<number>,
  options: EigenSelection,
  eigvalsOnly: boolean
): number[] | TridiagonalEigenResult {
  const diag = Float64Array.from(parseRealVector(fn, d, { requireFinite: true }));
  const off = Float64Array.from(parseRealVector(fn, e, { requireFinite: true }));
  const n = diag.length;
  if (off.length !== n - 1) {
    throw new RangeError(`${fn}: d (${n}) must have one element more than e (${off.length})`);
  }
  const Q = eigvalsOnly ? [] : identityRows(n);
  const { values, vectors } = tridiagonalEigen(fn, diag, off, Q, !eigvalsOnly);
  const keep = selected(fn, values, options);
  const chosen = keep.map((i) => values[i]);
  if (eigvalsOnly) return chosen;
  return { values: chosen, vectors: vectors.map((row) => keep.map((i) => row[i])) };
}

/**
 * Eigenvalues of a real symmetric tridiagonal matrix, from its two diagonals (SciPy
 * `eigvalsh_tridiagonal`).
 *
 * @param d - The diagonal, length `n`.
 * @param e - The off-diagonal, length `n - 1`.
 * @param options - `{ select, selectRange }`.
 * @returns The eigenvalues in ascending order.
 */
export function eigvalshTridiagonal(
  d: ArrayLike<number>,
  e: ArrayLike<number>,
  options: EigenSelection = {}
): number[] {
  return solveTridiagonal('eigvalshTridiagonal', d, e, options, true) as number[];
}

/** Reduce a symmetric band matrix in place to tridiagonal form, by Schwarz's bulge chasing. */
function bandToTridiagonal(A: number[][], bandwidth: number, Q: number[][] | null): void {
  const n = A.length;
  const rotate = (r: number, c: number, reach: number): void => {
    // A rotation of rows and columns r - 1 and r makes A[r][c] zero.
    const x = A[r - 1][c];
    const y = A[r][c];
    if (y === 0) return;
    const h = Math.hypot(x, y);
    const cs = x / h;
    const sn = y / h;
    const lo = Math.max(0, r - 1 - reach);
    const hi = Math.min(n - 1, r + reach);
    const upper = A[r - 1];
    const lower = A[r];
    for (let j = lo; j <= hi; j++) {
      const a = upper[j];
      const b = lower[j];
      upper[j] = cs * a + sn * b;
      lower[j] = cs * b - sn * a;
    }
    for (let i = lo; i <= hi; i++) {
      const row = A[i];
      const a = row[r - 1];
      const b = row[r];
      row[r - 1] = cs * a + sn * b;
      row[r] = cs * b - sn * a;
    }
    A[r][c] = 0;
    A[c][r] = 0;
    if (Q === null) return;
    for (const row of Q) {
      const a = row[r - 1];
      const b = row[r];
      row[r - 1] = cs * a + sn * b;
      row[r] = cs * b - sn * a;
    }
  };
  for (let d = Math.min(bandwidth, n - 1); d >= 2; d--) {
    for (let k = 0; k + d < n; k++) {
      // The rotation at (r, c) fills in the entry (r + d, r - 1); chase it off the end.
      for (let r = k + d, c = k; r < n; c = r - 1, r += d) rotate(r, c, d);
    }
  }
}

/** Eigenpairs of a symmetric matrix with half-bandwidth `bandwidth`. `A` is overwritten. */
function symmetricBandEigen(
  fn: string,
  A: number[][],
  bandwidth: number,
  computeVectors: boolean
): { values: number[]; vectors: number[][] } {
  const n = A.length;
  const Q = computeVectors ? identityRows(n) : null;
  bandToTridiagonal(A, bandwidth, Q);
  const d = Float64Array.from(A, (row, i) => row[i]);
  const e = Float64Array.from({ length: Math.max(0, n - 1) }, (_, i) => A[i + 1][i]);
  return tridiagonalEigen(fn, d, e, Q ?? [], computeVectors);
}

/** Eigenvalues of a Hermitian matrix with the eigenvectors as rows of complex pairs. */
interface HermitianEigen {
  values: number[];
  vectors: { re: Float64Array; im: Float64Array }[];
}

/**
 * Eigenpairs of the Hermitian matrix `re + i im` with half-bandwidth `bandwidth`.
 *
 * The real symmetric matrix with the 2 × 2 blocks `[[a, -b], [b, a]]` has each eigenvalue twice,
 * and a real eigenvector `(x_k, y_k)` gives the complex eigenvector `x_k + i y_k`. Two real
 * eigenvectors can give dependent complex ones, so a pivoted Gram-Schmidt picks an orthonormal
 * basis inside each group of close eigenvalues.
 */
function hermitianEigen(
  fn: string,
  re: number[][],
  im: number[][],
  bandwidth: number,
  computeVectors: boolean
): HermitianEigen {
  const n = re.length;
  const K = Array.from({ length: 2 * n }, () => new Array<number>(2 * n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      K[2 * i][2 * j] = re[i][j];
      K[2 * i + 1][2 * j + 1] = re[i][j];
      K[2 * i + 1][2 * j] = im[i][j];
      K[2 * i][2 * j + 1] = -im[i][j];
    }
  }
  const { values, vectors } = symmetricBandEigen(fn, K, 2 * bandwidth + 1, computeVectors);
  const single = Array.from({ length: n }, (_, k) => (values[2 * k] + values[2 * k + 1]) / 2);
  if (!computeVectors) return { values: single, vectors: [] };
  const norm = Math.max(Math.abs(single[0] ?? 0), Math.abs(single[n - 1] ?? 0));
  const basis: { re: Float64Array; im: Float64Array }[] = [];
  for (let start = 0; start < n;) {
    let end = start + 1;
    while (end < n && single[end] - single[end - 1] <= 1e-6 * norm) end++;
    const candidates = Array.from({ length: 2 * (end - start) }, (_, k) => {
      const column = 2 * start + k;
      const x = Float64Array.from({ length: n }, (_, i) => vectors[2 * i][column]);
      const y = Float64Array.from({ length: n }, (_, i) => vectors[2 * i + 1][column]);
      return { column, re: x, im: y };
    });
    const picked: typeof candidates = [];
    while (picked.length < end - start) {
      let best = candidates[0];
      let bestNorm = -1;
      for (const v of candidates) {
        let s = 0;
        for (let i = 0; i < n; i++) s += v.re[i] * v.re[i] + v.im[i] * v.im[i];
        if (s > bestNorm + 1e-3) {
          best = v;
          bestNorm = s;
        }
      }
      candidates.splice(candidates.indexOf(best), 1);
      for (let pass = 0; pass < 2; pass++) for (const q of picked) removeComponent(best, q);
      const size = Math.hypot(...best.re, ...best.im);
      best.re.forEach((x, i) => (best.re[i] = x / size));
      best.im.forEach((x, i) => (best.im[i] = x / size));
      picked.push(best);
      for (const v of candidates) removeComponent(v, best);
    }
    picked.sort((a, b) => a.column - b.column);
    basis.push(...picked);
    start = end;
  }
  return { values: single, vectors: basis };
}

/** `v -= (qᴴ v) q` for a unit vector `q`. */
function removeComponent(
  v: { re: Float64Array; im: Float64Array },
  q: { re: Float64Array; im: Float64Array }
): void {
  let sr = 0;
  let si = 0;
  for (let i = 0; i < v.re.length; i++) {
    sr += q.re[i] * v.re[i] + q.im[i] * v.im[i];
    si += q.re[i] * v.im[i] - q.im[i] * v.re[i];
  }
  for (let i = 0; i < v.re.length; i++) {
    const x = q.re[i];
    const y = q.im[i];
    v.re[i] -= sr * x - si * y;
    v.im[i] -= sr * y + si * x;
  }
}

function assertFiniteEntries(fn: string, M: ParsedMatrix): void {
  for (const part of M.im === null ? [M.re] : [M.re, M.im]) {
    for (const row of part) {
      for (const x of row) {
        if (!Number.isFinite(x)) throw new RangeError(`${fn}: matrix entries must be finite`);
      }
    }
  }
}

/** Expand band storage to the full Hermitian matrix. */
function expandBand(
  M: ParsedMatrix,
  lower: boolean
): { re: number[][]; im: number[][] | null; bandwidth: number } {
  const n = M.cols;
  const bandwidth = M.rows - 1;
  const re = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const im = M.im === null ? null : Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let k = 0; k <= bandwidth; k++) {
    // Diagonal k: the entry (j + k, j) in lower form, (j - k, j) in upper form.
    const row = lower ? k : bandwidth - k;
    for (let j = lower ? 0 : k; j < (lower ? n - k : n); j++) {
      const i = lower ? j + k : j - k;
      re[i][j] = M.re[row][j];
      re[j][i] = M.re[row][j];
      if (im === null || M.im === null || k === 0) continue;
      im[i][j] = M.im[row][j];
      im[j][i] = -M.im[row][j];
    }
  }
  return { re, im, bandwidth };
}

function solveBanded(
  fn: string,
  aBand: ComplexOrRealMatrixInput,
  options: EigvalsBandedOptions,
  eigvalsOnly: boolean
): number[] | BandedEigenResult {
  const M = parseMatrix(fn, aBand);
  assertFiniteEntries(fn, M);
  if (M.rows === 0 || M.cols === 0) return eigvalsOnly ? [] : { values: [], vectors: [] };
  const { re, im, bandwidth } = expandBand(M, options.lower === true);
  const n = re.length;
  if (im === null) {
    const { values, vectors } = symmetricBandEigen(fn, re, bandwidth, !eigvalsOnly);
    const keep = selected(fn, values, options);
    const chosen = keep.map((i) => values[i]);
    if (eigvalsOnly) return chosen;
    return { values: chosen, vectors: vectors.map((row) => keep.map((i) => row[i])) };
  }
  const { values, vectors } = hermitianEigen(fn, re, im, bandwidth, !eigvalsOnly);
  const keep = selected(fn, values, options);
  const chosen = keep.map((i) => values[i]);
  if (eigvalsOnly) return chosen;
  return {
    values: chosen,
    vectors: Array.from({ length: n }, (_, i) =>
      keep.map((k) => new Complex(vectors[k].re[i], vectors[k].im[i]))
    ),
  };
}

/**
 * Eigenvalues and eigenvectors of a real symmetric or complex Hermitian band matrix (SciPy
 * `eig_banded`). Rotations reduce the band to a tridiagonal matrix, and the QL method solves that.
 *
 * The band storage has shape `(u + 1) × n`, for `u` diagonals beside the main one:
 * `aBand[u + i - j][j] = A[i][j]` for `i <= j` in upper form, and `aBand[i - j][j] = A[i][j]` for
 * `i >= j` in lower form.
 *
 * @param aBand - Band storage of the matrix, real or complex.
 * @param options - `{ lower, eigvalsOnly, select, selectRange }`.
 * @returns `{ values, vectors }`, or the eigenvalues when `eigvalsOnly` is `true`.
 * @throws NumericError when the iteration does not converge.
 * @example
 * eigBanded([[0, 1], [2, 2]]).values // [1, 3]
 */
export function eigBanded(
  aBand: ComplexOrRealMatrixInput,
  options: EigBandedOptions & { eigvalsOnly: true }
): number[];
export function eigBanded(
  aBand: ComplexOrRealMatrixInput,
  options?: EigBandedOptions & { eigvalsOnly?: false }
): BandedEigenResult;
export function eigBanded(
  aBand: ComplexOrRealMatrixInput,
  options: EigBandedOptions = {}
): number[] | BandedEigenResult {
  return solveBanded('eigBanded', aBand, options, options.eigvalsOnly === true);
}

/**
 * Eigenvalues of a real symmetric or complex Hermitian band matrix (SciPy `eigvals_banded`). See
 * {@link eigBanded} for the band storage.
 *
 * @param aBand - Band storage of the matrix, real or complex.
 * @param options - `{ lower, select, selectRange }`.
 * @returns The eigenvalues in ascending order.
 */
export function eigvalsBanded(
  aBand: ComplexOrRealMatrixInput,
  options: EigvalsBandedOptions = {}
): number[] {
  return solveBanded('eigvalsBanded', aBand, options, true) as number[];
}

/** Options of {@link pinvh}. */
export interface PinvhOptions {
  /** Absolute threshold. Default 0. */
  atol?: number;
  /** Threshold relative to the largest absolute eigenvalue. Default `n * 2^-52`. */
  rtol?: number;
  /** Whether to read the lower triangle (the default) or the upper one. */
  lower?: boolean;
  /** Return `{ B, rank }` in place of the matrix. */
  returnRank?: boolean;
}

/** Result of {@link pinvh} with `returnRank: true`. */
export interface PinvhRankResult {
  /** The pseudoinverse. */
  B: number[][] | Complex[][];
  /** The number of eigenvalues above the threshold. */
  rank: number;
}

/**
 * Moore-Penrose pseudoinverse of a real symmetric or complex Hermitian matrix (SciPy `pinvh`), from
 * its eigenvalues. An eigenvalue counts as zero when its absolute value is at most
 * `atol + rtol · max|λ|`. Only one triangle of the matrix is read.
 *
 * @param A - A square symmetric or Hermitian matrix.
 * @param options - `{ atol, rtol, lower, returnRank }`.
 * @returns The pseudoinverse, or `{ B, rank }` when `returnRank` is `true`.
 * @throws RangeError when the matrix is not square or a threshold is negative.
 * @example
 * pinvh([[2, 0], [0, 0]]) // [[0.5, 0], [0, 0]]
 */
export function pinvh(
  A: ComplexOrRealMatrixInput,
  options: PinvhOptions & { returnRank: true }
): PinvhRankResult;
export function pinvh(
  A: ComplexOrRealMatrixInput,
  options?: PinvhOptions & { returnRank?: false }
): number[][] | Complex[][];
export function pinvh(
  A: ComplexOrRealMatrixInput,
  options: PinvhOptions = {}
): number[][] | Complex[][] | PinvhRankResult {
  const M = parseMatrix('pinvh', A);
  const n = M.rows;
  if (n !== M.cols) throw notSquareError(`pinvh: matrix must be square (got ${n}×${M.cols})`);
  assertFiniteEntries('pinvh', M);
  const atol = requireFiniteNumber('pinvh', 'atol', options.atol ?? 0);
  const rtol = requireFiniteNumber('pinvh', 'rtol', options.rtol ?? n * Number.EPSILON);
  if (atol < 0 || rtol < 0) throw new RangeError('pinvh: atol and rtol must not be negative');
  const lower = options.lower ?? true;
  // Reflect the triangle: entry (i, j) comes from the chosen side.
  const stored = (i: number, j: number): boolean => (lower ? i >= j : i <= j);
  const re = M.re.map((row, i) => row.map((x, j) => (stored(i, j) ? x : M.re[j][i])));
  const imaginary = M.im;
  if (imaginary === null) {
    const { values, vectors } = symmetricBandEigen('pinvh', re, Math.max(0, n - 1), true);
    const keep = aboveThreshold(values, atol, rtol);
    const B = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) =>
        keep.reduce((s, k) => s + (vectors[i][k] * vectors[j][k]) / values[k], 0)
      )
    );
    return options.returnRank ? { B, rank: keep.length } : B;
  }
  const im = imaginary.map((row, i) =>
    row.map((x, j) => (i === j ? 0 : stored(i, j) ? x : -imaginary[j][i]))
  );
  const { values, vectors } = hermitianEigen('pinvh', re, im, Math.max(0, n - 1), true);
  const keep = aboveThreshold(values, atol, rtol);
  const B = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      let sr = 0;
      let si = 0;
      for (const k of keep) {
        const u = vectors[k];
        sr += (u.re[i] * u.re[j] + u.im[i] * u.im[j]) / values[k];
        si += (u.im[i] * u.re[j] - u.re[i] * u.im[j]) / values[k];
      }
      return new Complex(sr, si);
    })
  );
  return options.returnRank ? { B, rank: keep.length } : B;
}

/** The positions of the eigenvalues above `atol + rtol · max|λ|`. */
function aboveThreshold(values: number[], atol: number, rtol: number): number[] {
  const limit = atol + rtol * values.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  return values.map((_, i) => i).filter((i) => Math.abs(values[i]) > limit);
}
