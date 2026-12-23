/**
 * Symmetric/Hermitian Eigensolver, Generalized SVD, Eigenvalue Condition Numbers,
 * Incremental/Sketch SVD, and Subset Eigensolver (#1703)
 *
 * Implements:
 * - {@link eigh} — SciPy/NumPy dedicated dense symmetric eigensolver with `subset_by_index` / `subset_by_value` & generalized `b`
 * - {@link eigvalsh} — symmetric eigenvalues in ascending order
 * - {@link svdvals} — singular values for 2-D and batched `(..., m, n)` inputs
 * - {@link svdappend} — MATLAB incremental Brand column/row-append SVD update
 * - {@link svdsketch} — MATLAB tolerance-driven randomized QB/SVD sketch
 * - {@link gsvd} — MATLAB generalized singular value decomposition
 * - {@link condeig} — MATLAB eigenvalue condition numbers `1 / |yᴴ x|`
 * - {@link eigsK} — MATLAB `eigs(A, k, sigma)` selecting `k` eigenvalues/vectors by criterion or shift
 *
 * @packageDocumentation
 */

import { createSeededRng } from '@danielsimonjr/mathts-core';
import { NumericError, notSquareError } from '@danielsimonjr/mathts-core/internal';
import { decompositionInputToNestedArray } from '../as-packed.js';
import { eig } from '../eigen/eig.js';
import { qr } from '../qr/qr.js';
import { singularValues, svd } from '../svd/svd.js';
import { cholesky } from '../triangular/cholesky.js';
import { lu, luSolve } from '../triangular/lu.js';
import type { LinalgMatrixInput } from './cholesky-ext.js';

/** Options for {@link eigh} and {@link eigvalsh}. */
export interface EighOptions {
  /** Which triangle to read: `'L'` (default) or `'U'`. */
  uplo?: 'L' | 'U';
  /** SciPy alias for `uplo`: `true` reads lower triangle (`'L'`), `false` reads upper (`'U'`). */
  lower?: boolean;
  /** Optional symmetric positive-definite `B` for generalized problem (SciPy `b=B`). */
  b?: LinalgMatrixInput;
  /** Generalized problem type (SciPy `type`): `1` (`A v = λ B v`, default), `2` (`A B v = λ v`), `3` (`B A v = λ v`). */
  type?: 1 | 2 | 3;
  /** When `true`, return only eigenvalues `number[]` (default `false`). */
  eigvalsOnly?: boolean;
  /** Snake-case alias for {@link eigvalsOnly}. */
  eigvals_only?: boolean;
  /** Inclusive 0-based eigenvalue index range `[lo, hi]` (SciPy `subset_by_index`). */
  subsetByIndex?: readonly [number, number];
  /** Snake-case alias for {@link subsetByIndex}. */
  subset_by_index?: readonly [number, number];
  /** Half-open value interval `(lo, hi]` selecting `lo < λ <= hi` (SciPy `subset_by_value`). */
  subsetByValue?: readonly [number, number];
  /** Snake-case alias for {@link subsetByValue}. */
  subset_by_value?: readonly [number, number];
  /** When `true` (default), reject non-finite entries. */
  checkFinite?: boolean;
}

/** Result of {@link eigh}: ascending real eigenvalues and orthonormal column eigenvectors. */
export interface EighResult {
  /** Selected eigenvalues in ascending order. */
  values: number[];
  /** Corresponding orthonormal eigenvectors as columns (`n × k`). */
  vectors: number[][];
}

/** Options for {@link svdappend}. */
export interface SvdAppendOptions {
  /** `'col'` (default, append columns `[A, B]`) or `'row'` (append rows `[A; B]`). */
  axis?: 'col' | 'row';
  /** Optional target maximum rank to truncate to. */
  rank?: number;
  /** Optional relative singular-value truncation tolerance. */
  tolerance?: number;
}

/** Result of {@link svdappend}. */
export interface SvdAppendResult {
  /** Updated left singular vectors `U`. */
  U: number[][];
  /** Updated singular values `S` in descending order. */
  S: number[];
  /** Updated right singular vectors `V`. */
  V: number[][];
}

/** Options for {@link svdsketch}. */
export interface SvdSketchOptions {
  /** Maximum subspace dimension (default `min(m, n)`). */
  maxSubspaceDimension?: number;
  /** Block size per adaptive randomized QB step (default `min(16, min(m, n))`). */
  blockSize?: number;
  /** Number of subspace power iterations per step for spectrum sharpening (default `1`). */
  powerIterations?: number;
  /** Deterministic PRNG seed (default `0x5f3759df`). */
  seed?: number;
}

/** Result of {@link svdsketch}. */
export interface SvdSketchResult {
  /** Approximate left singular vectors `U` (`m × r`). */
  U: number[][];
  /** Approximate singular values `S` (length `r`, descending). */
  S: number[];
  /** Approximate right singular vectors `V` (`n × r`). */
  V: number[][];
  /** Relative Frobenius approximation error `‖A - U diag(S) Vᵀ‖_F / ‖A‖_F`. */
  apxErr: number;
}

/** Result of {@link gsvd}: generalized SVD `A = U C Xᵀ`, `B = V S Xᵀ`, `Cᵀ C + Sᵀ S = I`. */
export interface GsvdResult {
  /** Orthogonal matrix `U` (`m × m`). */
  U: number[][];
  /** Orthogonal matrix `V` (`p × p`). */
  V: number[][];
  /** Square matrix `X` (`n × n`) satisfying `A = U C Xᵀ` and `B = V S Xᵀ`. */
  X: number[][];
  /** Non-negative diagonal-structured `m × n` factor `C`. */
  C: number[][];
  /** Non-negative diagonal-structured `p × n` factor `S`. */
  S: number[][];
  /** Generalized singular values `c_i / s_i` (may include `Infinity` when `s_i === 0`). */
  generalizedSingularValues: number[];
}

/** Options for {@link condeig}. */
export interface CondeigOptions {
  /** When `true`, return `{ values, vectors, conditionNumbers }` instead of just `number[]`. */
  fullOutput?: boolean;
}

/** Detailed result of {@link condeig} when `{ fullOutput: true }` is set. */
export interface CondeigFullResult {
  /** Eigenvalues `{ re, im }[]`. */
  values: Array<{ re: number; im: number }>;
  /** Right eigenvectors (real part, rows matching `eig`). */
  vectors: number[][];
  /** Right eigenvectors (imaginary part). */
  vectorsIm: number[][];
  /** Condition numbers `s_i = 1 / |y_iᴴ x_i| >= 1` (`Infinity` for defective eigenvalues). */
  conditionNumbers: number[];
}

/** Selection criterion or numeric shift for {@link eigsK} (MATLAB `eigs(A, k, sigma)`). */
export type EigsSigma =
  | 'largestabs'
  | 'smallestabs'
  | 'largestreal'
  | 'smallestreal'
  | 'largestimag'
  | 'smallestimag'
  | 'LM'
  | 'SM'
  | 'LR'
  | 'SR'
  | 'LI'
  | 'SI'
  | number;

/** Options for {@link eigsK}. */
export interface EigsKOptions {
  /** Whether to compute eigenvectors (default `true`). */
  computeVectors?: boolean;
}

/** Result of {@link eigsK}. */
export interface EigsKResult {
  /** Selected `k` eigenvalues `{ re, im }[]`. */
  values: Array<{ re: number; im: number }>;
  /** Corresponding eigenvectors as columns (`n × k`, real part). */
  vectors: number[][];
  /** Imaginary part of column eigenvectors (`n × k`). */
  vectorsIm: number[][];
}

/** Householder tridiagonalization of a symmetric matrix `S`: returns `Q` (`n × n`), `diag` (`n`), `off` (`n - 1`) with `Qᵀ S Q = T`. */
function householderTridiag(S: number[][]): {
  Q: number[][];
  diag: Float64Array;
  off: Float64Array;
} {
  const n = S.length;
  const A = S.map((r) => r.slice());
  const Q = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );
  const diag = new Float64Array(n);
  const off = new Float64Array(Math.max(0, n - 1));

  for (let k = 0; k < n - 2; k++) {
    let scale = 0;
    for (let i = k + 1; i < n; i++) scale = Math.max(scale, Math.abs(A[i][k]));
    if (scale === 0) {
      off[k] = 0;
      continue;
    }
    const v = new Float64Array(n - k - 1);
    let ss = 0;
    for (let i = k + 1; i < n; i++) {
      const val = A[i][k] / scale;
      v[i - k - 1] = val;
      ss += val * val;
    }
    const norm = Math.sqrt(ss);
    const sgn = v[0] >= 0 ? 1 : -1;
    const alpha = -sgn * norm;
    v[0] -= alpha;
    let vv = 0;
    for (let i = 0; i < v.length; i++) vv += v[i] * v[i];
    if (vv === 0) continue;
    const beta = 2 / vv;

    // p = beta * A[k+1:, k+1:] * v
    const m = v.length;
    const p = new Float64Array(m);
    for (let i = 0; i < m; i++) {
      let s = 0;
      for (let j = 0; j < m; j++) s += A[k + 1 + i][k + 1 + j] * v[j];
      p[i] = beta * s;
    }
    let vp = 0;
    for (let i = 0; i < m; i++) vp += v[i] * p[i];
    const halfBetaVp = (beta * vp) / 2;
    const w = new Float64Array(m);
    for (let i = 0; i < m; i++) w[i] = p[i] - halfBetaVp * v[i];

    // Symmetric rank-2 update A[k+1:, k+1:] -= v w^T + w v^T
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) {
        A[k + 1 + i][k + 1 + j] -= v[i] * w[j] + w[i] * v[j];
      }
    }
    off[k] = scale * alpha;

    // Accumulate Q = Q * H_k
    for (let i = 0; i < n; i++) {
      let dot = 0;
      for (let j = 0; j < m; j++) dot += Q[i][k + 1 + j] * v[j];
      const fac = beta * dot;
      for (let j = 0; j < m; j++) Q[i][k + 1 + j] -= fac * v[j];
    }
  }

  for (let i = 0; i < n; i++) diag[i] = A[i][i];
  if (n >= 2) off[n - 2] = A[n - 1][n - 2];

  return { Q, diag, off };
}

/**
 * Implicit QL algorithm with Wilkinson shift on symmetric tridiagonal `(diag, off)`
 * accumulating eigenvectors directly into `Q` (`n × n`, columns are eigenvectors).
 * Returns eigenvalues and eigenvectors sorted in ascending order. `fn` names the caller in an error.
 */
export function symTridiagQL(
  diagIn: Float64Array,
  offIn: Float64Array,
  Q: number[][],
  computeVectors: boolean,
  fn = 'eigh'
): { values: number[]; vectors: number[][] } {
  const n = diagIn.length;
  const d = new Float64Array(diagIn);
  const e = new Float64Array(n);
  for (let i = 0; i < n - 1; i++) e[i] = offIn[i];

  const maxIter = 80;
  for (let l = 0; l < n; l++) {
    let iter = 0;
    let m: number;
    do {
      for (m = l; m < n - 1; m++) {
        const dd = Math.abs(d[m]) + Math.abs(d[m + 1]);
        if (Math.abs(e[m]) <= 2.220446049250313e-16 * dd) break;
      }
      if (m !== l) {
        if (iter++ >= maxIter) {
          throw new NumericError({
            reason: 'convergence',
            fn,
            message: `${fn}: symmetric tridiagonal QL iteration did not converge`,
          });
        }
        let g = (d[l + 1] - d[l]) / (2 * e[l]);
        let r = Math.hypot(g, 1);
        g = d[m] - d[l] + e[l] / (g + (g >= 0 ? r : -r));
        let s = 1;
        let c = 1;
        let p = 0;
        let i: number;
        for (i = m - 1; i >= l; i--) {
          const f = s * e[i];
          const b = c * e[i];
          r = Math.hypot(f, g);
          e[i + 1] = r;
          if (r === 0) {
            d[i + 1] -= p;
            e[m] = 0;
            break;
          }
          s = f / r;
          c = g / r;
          g = d[i + 1] - p;
          r = (d[i] - g) * s + 2 * c * b;
          p = s * r;
          d[i + 1] = g + p;
          g = c * r - b;
          if (computeVectors) {
            for (let row = 0; row < n; row++) {
              const qi1 = Q[row][i + 1];
              const qi = Q[row][i];
              Q[row][i + 1] = s * qi + c * qi1;
              Q[row][i] = c * qi - s * qi1;
            }
          }
        }
        if (r === 0 && i >= l) continue;
        d[l] -= p;
        e[l] = g;
        e[m] = 0;
      }
    } while (m !== l);
  }

  // Sort eigenvalues ascending and reorder columns of Q identically
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => d[a] - d[b]);
  const values = order.map((idx) => d[idx]);
  const vectors = computeVectors
    ? Array.from({ length: n }, (_, r) => order.map((idx) => Q[r][idx]))
    : [];
  return { values, vectors };
}

/**
 * Dense real symmetric eigensolver (matching `scipy.linalg.eigh` / `numpy.linalg.eigh`).
 *
 * Uses Householder tridiagonalization followed by implicit QL with Wilkinson shifts.
 * Eigenvalues are returned in ascending order, and eigenvectors as orthonormal columns (`n × k`).
 * Supports generalized symmetric-definite problems (`b`, `type: 1 | 2 | 3`) and subset
 * selection (`subsetByIndex` / `subset_by_index` and `subsetByValue` / `subset_by_value`).
 *
 * @param A - Real symmetric `n × n` matrix.
 * @param options - Optional {@link EighOptions}.
 * @returns `{ values, vectors }` (or `number[]` when `eigvalsOnly` / `eigvals_only` is `true`).
 */
export function eigh(
  A: LinalgMatrixInput,
  options: EighOptions & ({ eigvalsOnly: true } | { eigvals_only: true })
): number[];
export function eigh(
  A: LinalgMatrixInput,
  options?: EighOptions & { eigvalsOnly?: false; eigvals_only?: false }
): EighResult;
export function eigh(A: LinalgMatrixInput, options?: EighOptions): EighResult | number[];
export function eigh(A: LinalgMatrixInput, options: EighOptions = {}): EighResult | number[] {
  const checkFinite = options.checkFinite ?? true;
  const eigvalsOnly = options.eigvalsOnly ?? options.eigvals_only ?? false;
  const uplo: 'L' | 'U' =
    options.lower !== undefined ? (options.lower ? 'L' : 'U') : (options.uplo ?? 'L');
  if (uplo !== 'L' && uplo !== 'U') {
    throw new TypeError(`eigh: uplo must be 'L' or 'U' (got "${String(uplo)}")`);
  }
  const subsetIdx = options.subsetByIndex ?? options.subset_by_index;
  const subsetVal = options.subsetByValue ?? options.subset_by_value;
  if (subsetIdx !== undefined && subsetVal !== undefined) {
    throw new TypeError('eigh: cannot specify both subsetByIndex and subsetByValue');
  }
  const genType = options.type ?? 1;
  if (genType !== 1 && genType !== 2 && genType !== 3) {
    throw new TypeError(`eigh: type must be 1, 2, or 3 (got ${String(genType)})`);
  }

  const rawA = decompositionInputToNestedArray(A);
  const n = rawA.length;
  for (let i = 0; i < n; i++) {
    if (rawA[i].length !== n) {
      throw notSquareError(`eigh: matrix must be square (got ${n}×${rawA[i].length})`);
    }
    if (checkFinite) {
      for (let j = 0; j < n; j++) {
        if (!Number.isFinite(rawA[i][j])) {
          throw new RangeError(`eigh: non-finite entry at (${i}, ${j})`);
        }
      }
    }
  }
  if (n === 0) {
    return eigvalsOnly ? [] : { values: [], vectors: [] };
  }

  // Symmetrize from chosen triangle (`uplo`)
  const S: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    S[i][i] = rawA[i][i];
    for (let j = 0; j < i; j++) {
      const val = uplo === 'L' ? rawA[i][j] : rawA[j][i];
      S[i][j] = val;
      S[j][i] = val;
    }
  }

  // Generalized reduction when `options.b` is supplied (B must be SPD).
  // Factor B = L Lᵀ.
  //   type 1: A v = λ B v  =>  (L⁻¹ A L⁻ᵀ) y = λ y,  v = L⁻ᵀ y
  //   type 2: A B v = λ v  =>  (Lᵀ A L) y = λ y,      v = L⁻ᵀ y
  //   type 3: B A v = λ v  =>  (Lᵀ A L) y = λ y,      v = L y
  let Lchol: number[][] | null = null;
  let workS = S;
  if (options.b !== undefined) {
    const rawB = decompositionInputToNestedArray(options.b);
    if (rawB.length !== n) {
      throw new RangeError(`eigh: B dimension (${rawB.length}) must match A (${n})`);
    }
    const symB: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      if (rawB[i].length !== n) throw notSquareError('eigh: B must be square');
      symB[i][i] = rawB[i][i];
      for (let j = 0; j < i; j++) {
        const val = uplo === 'L' ? rawB[i][j] : rawB[j][i];
        symB[i][j] = val;
        symB[j][i] = val;
      }
    }
    Lchol = cholesky(symB, { lower: true, checkFinite }).L.toArray();

    if (genType === 1) {
      // Solve L * Y = S  =>  Y = L⁻¹ S
      const Y: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      for (let col = 0; col < n; col++) {
        for (let i = 0; i < n; i++) {
          let s = S[i][col];
          for (let k = 0; k < i; k++) s -= Lchol[i][k] * Y[k][col];
          Y[i][col] = s / Lchol[i][i];
        }
      }
      // Solve L * Z = Yᵀ => Zᵀ = L⁻¹ S L⁻ᵀ
      const C: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      for (let row = 0; row < n; row++) {
        for (let j = 0; j < n; j++) {
          let s = Y[row][j];
          for (let k = 0; k < j; k++) s -= Lchol[j][k] * C[row][k];
          C[row][j] = s / Lchol[j][j];
        }
      }
      // Enforce exact symmetry
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < i; j++) {
          const avg = 0.5 * (C[i][j] + C[j][i]);
          C[i][j] = avg;
          C[j][i] = avg;
        }
      }
      workS = C;
    } else {
      // C = Lᵀ * S * L
      const SL: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          let s = 0;
          for (let k = j; k < n; k++) s += S[i][k] * Lchol[k][j];
          SL[i][j] = s;
        }
      }
      const C: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      for (let i = 0; i < n; i++) {
        for (let j = 0; j <= i; j++) {
          let s = 0;
          for (let k = i; k < n; k++) s += Lchol[k][i] * SL[k][j];
          C[i][j] = s;
          C[j][i] = s;
        }
      }
      workS = C;
    }
  }

  // Scale by max entry to avoid overflow/underflow in Householder squares
  let maxAbs = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) maxAbs = Math.max(maxAbs, Math.abs(workS[i][j]));
  }
  const scale = maxAbs > 0 ? maxAbs : 1;
  const scaledS = scale === 1 ? workS : workS.map((r) => r.map((v) => v / scale));

  const { Q, diag, off } = householderTridiag(scaledS);
  const { values: rawVals, vectors: rawVecs } = symTridiagQL(diag, off, Q, !eigvalsOnly);
  const allValues = scale === 1 ? rawVals : rawVals.map((v) => v * scale);

  // Determine subset indices
  let keepIndices: number[];
  if (subsetIdx !== undefined) {
    const [lo, hi] = subsetIdx;
    if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < 0 || hi >= n || lo > hi) {
      throw new RangeError(
        `eigh: subsetByIndex [${lo}, ${hi}] out of bounds for matrix of order ${n}`
      );
    }
    keepIndices = [];
    for (let idx = lo; idx <= hi; idx++) keepIndices.push(idx);
  } else if (subsetVal !== undefined) {
    const [lo, hi] = subsetVal;
    if (!(lo < hi)) {
      throw new RangeError(`eigh: subsetByValue requires lo < hi (got [${lo}, ${hi}])`);
    }
    keepIndices = [];
    for (let idx = 0; idx < n; idx++) {
      if (allValues[idx] > lo && allValues[idx] <= hi) keepIndices.push(idx);
    }
  } else {
    keepIndices = Array.from({ length: n }, (_, i) => i);
  }

  const values = keepIndices.map((idx) => allValues[idx]);
  if (eigvalsOnly) return values;

  const k = keepIndices.length;
  let vectors: number[][] = Array.from({ length: n }, (_, r) =>
    keepIndices.map((idx) => rawVecs[r][idx])
  );

  // Back-transform eigenvectors for generalized problem
  if (Lchol !== null) {
    const transformed: number[][] = Array.from({ length: n }, () => new Array<number>(k).fill(0));
    if (genType === 1 || genType === 2) {
      // Solve Lᵀ v = y for each column
      for (let col = 0; col < k; col++) {
        for (let i = n - 1; i >= 0; i--) {
          let s = vectors[i][col];
          for (let j = i + 1; j < n; j++) s -= Lchol[j][i] * transformed[j][col];
          transformed[i][col] = s / Lchol[i][i];
        }
      }
    } else {
      // v = L y
      for (let col = 0; col < k; col++) {
        for (let i = 0; i < n; i++) {
          let s = 0;
          for (let j = 0; j <= i; j++) s += Lchol[i][j] * vectors[j][col];
          transformed[i][col] = s;
        }
      }
    }
    vectors = transformed;
  }

  return { values, vectors };
}

/**
 * Compute eigenvalues of a real symmetric (or generalized symmetric-definite) matrix in
 * ascending order (matching `numpy.linalg.eigvalsh` / `scipy.linalg.eigvalsh`).
 *
 * @param A - Real symmetric `n × n` matrix.
 * @param options - Optional {@link EighOptions} (excluding `eigvalsOnly`).
 * @returns Ascending array of real eigenvalues.
 */
export function eigvalsh(
  A: LinalgMatrixInput,
  options: Omit<EighOptions, 'eigvalsOnly' | 'eigvals_only'> = {}
): number[] {
  return eigh(A, { ...options, eigvalsOnly: true });
}

/** Check if nested input is a 2-D numeric matrix (vs higher-dimensional batched stack). */
function isNested2D(x: unknown): x is readonly (readonly number[])[] {
  if (!Array.isArray(x) || x.length === 0) return true;
  const first = x[0];
  if (!Array.isArray(first)) return false;
  if (first.length === 0) return true;
  return !Array.isArray(first[0]);
}

/**
 * Compute singular values of a 2-D matrix or a batched stack of matrices `(..., m, n)`
 * (matching `numpy.linalg.svdvals` / `scipy.linalg.svdvals`).
 *
 * For a 2-D matrix returns `number[]` of length `min(m, n)`.
 * For a batched `(d_0, ..., d_{r-1}, m, n)` nested array returns a `(d_0, ..., d_{r-1}, min(m, n))` array.
 *
 * @param A - 2-D matrix or N-D batched nested array of matrices.
 * @returns Descending singular values per matrix.
 */
export function svdvals(A: LinalgMatrixInput | readonly unknown[]): number[] | unknown[] {
  if (!Array.isArray(A) || isNested2D(A)) {
    return singularValues(A as LinalgMatrixInput);
  }
  return A.map((slice) => svdvals(slice as LinalgMatrixInput | readonly unknown[]));
}

/**
 * Update an economy SVD `A = U diag(S) Vᵀ` when appending new columns (`[A, B]`, default)
 * or new rows (`[A; B]`, `axis: 'row'`) using Brand's incremental SVD algorithm
 * (MATLAB `[U1, S1, V1] = svdappend(U, S, V, B)`).
 *
 * @param U - Left singular vectors (`m × r`).
 * @param S - Singular values (length `r`, descending).
 * @param V - Right singular vectors (`n × r`).
 * @param B - Appended columns (`m × p` when `axis === 'col'`) or rows (`p × n` when `axis === 'row'`).
 * @param options - Optional `{ axis?: 'col' | 'row', rank?: number, tolerance?: number }`.
 * @returns Updated `{ U, S, V }`.
 */
export function svdappend(
  U: LinalgMatrixInput,
  S: readonly number[] | Float64Array,
  V: LinalgMatrixInput,
  B: LinalgMatrixInput,
  options: SvdAppendOptions = {}
): SvdAppendResult {
  const axis = options.axis ?? 'col';
  if (axis !== 'col' && axis !== 'row') {
    throw new TypeError(`svdappend: axis must be 'col' or 'row' (got "${String(axis)}")`);
  }
  const uMat = decompositionInputToNestedArray(U);
  const vMat = decompositionInputToNestedArray(V);
  const bMat = decompositionInputToNestedArray(B);
  const sArr = Array.from(S);

  // Row append [A; B] is the exact transpose dual of column append [Aᵀ, Bᵀ]
  if (axis === 'row') {
    const bT = bMat.length === 0 ? [] : bMat[0].map((_, j) => bMat.map((row) => row[j]));
    const dual = svdappend(vMat, sArr, uMat, bT, { ...options, axis: 'col' });
    return { U: dual.V, S: dual.S, V: dual.U };
  }

  const m = uMat.length;
  const r = m > 0 ? uMat[0].length : 0;
  const n = vMat.length;
  const p = bMat.length > 0 ? bMat[0].length : 0;

  if (sArr.length !== r || (n > 0 && vMat[0].length !== r)) {
    throw new RangeError('svdappend: U, S, V inner rank dimensions do not match');
  }
  if (bMat.length !== m) {
    throw new RangeError(`svdappend: B row count (${bMat.length}) must match U rows (${m})`);
  }

  // Project B onto U: M = Uᵀ B (r × p)
  const M: number[][] = Array.from({ length: r }, () => new Array<number>(p).fill(0));
  for (let i = 0; i < r; i++) {
    for (let j = 0; j < p; j++) {
      let s = 0;
      for (let row = 0; row < m; row++) s += uMat[row][i] * bMat[row][j];
      M[i][j] = s;
    }
  }

  // Orthogonal residual P_raw = B - U M (m × p)
  const Praw: number[][] = Array.from({ length: m }, (_, row) =>
    Array.from({ length: p }, (_, j) => {
      let acc = bMat[row][j];
      for (let i = 0; i < r; i++) acc -= uMat[row][i] * M[i][j];
      return acc;
    })
  );
  // Re-orthogonalize against U once for machine precision
  for (let i = 0; i < r; i++) {
    for (let j = 0; j < p; j++) {
      let corr = 0;
      for (let row = 0; row < m; row++) corr += uMat[row][i] * Praw[row][j];
      M[i][j] += corr;
      for (let row = 0; row < m; row++) Praw[row][j] -= corr * uMat[row][i];
    }
  }

  // Orthonormalize columns of Praw with modified Gram-Schmidt (keeping only independent columns)
  const Pcols: number[][] = [];
  const Ra: number[][] = []; // q × p where q = Pcols.length
  const maxB = bMat.reduce((mx, row) => Math.max(mx, ...row.map(Math.abs)), 0);
  const orthTol = 1e-13 * Math.max(1, maxB);

  for (let j = 0; j < p; j++) {
    const col = Praw.map((row) => row[j]);
    const coeffs = new Array<number>(Pcols.length).fill(0);
    for (let pass = 0; pass < 2; pass++) {
      for (let c = 0; c < Pcols.length; c++) {
        let dot = 0;
        for (let row = 0; row < m; row++) dot += Pcols[c][row] * col[row];
        coeffs[c] += dot;
        for (let row = 0; row < m; row++) col[row] -= dot * Pcols[c][row];
      }
    }
    let ss = 0;
    for (let row = 0; row < m; row++) ss += col[row] * col[row];
    const nrm = Math.sqrt(ss);
    for (let c = 0; c < Pcols.length; c++) Ra[c][j] = coeffs[c];
    if (nrm > orthTol && r + Pcols.length < m) {
      const unit = col.map((v) => v / nrm);
      Pcols.push(unit);
      const newRaRow = new Array<number>(p).fill(0);
      newRaRow[j] = nrm;
      Ra.push(newRaRow);
    }
  }

  const q = Pcols.length;
  // Form middle matrix K of size (r + q) × (r + p):
  //   K = [[diag(S), M], [0, Ra]]
  const kRows = r + q;
  const kCols = r + p;
  const K: number[][] = Array.from({ length: kRows }, () => new Array<number>(kCols).fill(0));
  for (let i = 0; i < r; i++) {
    K[i][i] = sArr[i];
    for (let j = 0; j < p; j++) K[i][r + j] = M[i][j];
  }
  for (let i = 0; i < q; i++) {
    for (let j = 0; j < p; j++) K[r + i][r + j] = Ra[i][j];
  }

  const { U: Uk, S: Sk, V: Vk } = svd(K, { fullMatrices: false });

  // Truncate by tolerance and/or rank if requested
  let keep = Sk.length;
  if (options.tolerance !== undefined && Sk.length > 0) {
    const cutoff = options.tolerance * Sk[0];
    while (keep > 0 && Sk[keep - 1] <= cutoff) keep--;
  }
  if (options.rank !== undefined) {
    keep = Math.min(keep, Math.max(0, Math.floor(options.rank)));
  }

  // U1 = [U, P] * Uk[:, 0:keep]  (m × keep)
  const U1: number[][] = Array.from({ length: m }, (_, row) => {
    const outRow = new Array<number>(keep).fill(0);
    for (let l = 0; l < keep; l++) {
      let s = 0;
      for (let i = 0; i < r; i++) s += uMat[row][i] * Uk[i][l];
      for (let i = 0; i < q; i++) s += Pcols[i][row] * Uk[r + i][l];
      outRow[l] = s;
    }
    return outRow;
  });

  // V1 = [[V, 0], [0, I_p]] * Vk[:, 0:keep]  ((n + p) × keep)
  const V1: number[][] = Array.from({ length: n + p }, (_, row) => {
    const outRow = new Array<number>(keep).fill(0);
    for (let l = 0; l < keep; l++) {
      if (row < n) {
        let s = 0;
        for (let i = 0; i < r; i++) s += vMat[row][i] * Vk[i][l];
        outRow[l] = s;
      } else {
        outRow[l] = Vk[r + (row - n)][l];
      }
    }
    return outRow;
  });

  return { U: U1, S: Sk.slice(0, keep), V: V1 };
}

/**
 * Tolerance-driven adaptive randomized SVD sketch (MATLAB `[U, S, V, apxErr] = svdsketch(A, tol)`).
 *
 * Incrementally constructs an orthonormal range basis `Q` using block randomized subspace
 * iteration until `‖A - Q Qᵀ A‖_F / ‖A‖_F <= tol` (or `maxSubspaceDimension` is reached),
 * then computes the exact SVD of the reduced `Qᵀ A` matrix.
 *
 * @param A - Real `m × n` matrix.
 * @param tol - Relative Frobenius error tolerance (default `Math.sqrt(Number.EPSILON) ≈ 1.49e-8`).
 * @param options - Optional {@link SvdSketchOptions}.
 * @returns `{ U, S, V, apxErr }`.
 */
export function svdsketch(
  A: LinalgMatrixInput,
  tol = Math.sqrt(Number.EPSILON),
  options: SvdSketchOptions = {}
): SvdSketchResult {
  if (!Number.isFinite(tol) || tol < 0) {
    throw new RangeError(`svdsketch: tol must be a non-negative finite number (got ${tol})`);
  }
  const rows = decompositionInputToNestedArray(A);
  const m = rows.length;
  const n = m > 0 ? rows[0].length : 0;
  if (m === 0 || n === 0) return { U: [], S: [], V: [], apxErr: 0 };

  let normA2 = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      const v = rows[i][j];
      if (!Number.isFinite(v))
        throw new RangeError('svdsketch: matrix contains non-finite entries');
      normA2 += v * v;
    }
  }
  if (normA2 === 0) {
    return { U: [], S: [], V: [], apxErr: 0 };
  }

  const minMN = Math.min(m, n);
  const maxDim = Math.min(minMN, Math.max(1, options.maxSubspaceDimension ?? minMN));
  const blockSize = Math.min(maxDim, Math.max(1, options.blockSize ?? Math.min(16, maxDim)));
  const powerIter = Math.max(0, options.powerIterations ?? 1);
  const rng = createSeededRng(options.seed ?? 0x5f3759df);

  const randn = (): number => rng.normal();

  // Orthonormal columns of Q (each length m) and corresponding rows of B = Qᵀ A (each length n)
  const Qcols: number[][] = [];
  const Brows: number[][] = [];
  let normB2 = 0;
  const targetErr2 = tol * tol * normA2;

  while (Qcols.length < maxDim) {
    const curK = Math.min(blockSize, maxDim - Qcols.length);
    // Draw random Gaussian matrix Omega (n × curK) and form Y = A * Omega (m × curK)
    let Y: number[][] = Array.from({ length: m }, () => new Array<number>(curK).fill(0));
    const Omega: number[][] = Array.from({ length: n }, () =>
      Array.from({ length: curK }, () => randn())
    );
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < curK; j++) {
        let s = 0;
        for (let k = 0; k < n; k++) s += rows[i][k] * Omega[k][j];
        Y[i][j] = s;
      }
    }

    // Power iterations: Y = A (Aᵀ Y) with intermediate QR stabilization
    for (let it = 0; it < powerIter; it++) {
      const qY = qr(Y, { mode: 'reduced' }).Q.toArray();
      const Z: number[][] = Array.from({ length: n }, () => new Array<number>(curK).fill(0));
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < curK; j++) {
          let s = 0;
          for (let k = 0; k < m; k++) s += rows[k][i] * qY[k][j];
          Z[i][j] = s;
        }
      }
      const qZ = qr(Z, { mode: 'reduced' }).Q.toArray();
      Y = Array.from({ length: m }, () => new Array<number>(curK).fill(0));
      for (let i = 0; i < m; i++) {
        for (let j = 0; j < curK; j++) {
          let s = 0;
          for (let k = 0; k < n; k++) s += rows[i][k] * qZ[k][j];
          Y[i][j] = s;
        }
      }
    }

    // Orthogonalize new columns against existing Qcols and each other
    let added = 0;
    for (let j = 0; j < curK && Qcols.length < maxDim; j++) {
      const col = Y.map((r) => r[j]);
      for (let pass = 0; pass < 2; pass++) {
        for (const q of Qcols) {
          let dot = 0;
          for (let i = 0; i < m; i++) dot += q[i] * col[i];
          for (let i = 0; i < m; i++) col[i] -= dot * q[i];
        }
      }
      let ss = 0;
      for (let i = 0; i < m; i++) ss += col[i] * col[i];
      const nrm = Math.sqrt(ss);
      if (nrm <= 1e-14 * Math.sqrt(normA2)) continue;
      const unit = col.map((v) => v / nrm);
      Qcols.push(unit);
      // Compute new row of B = unitᵀ * A
      const bRow = new Array<number>(n).fill(0);
      for (let c = 0; c < n; c++) {
        let s = 0;
        for (let i = 0; i < m; i++) s += unit[i] * rows[i][c];
        bRow[c] = s;
        normB2 += s * s;
      }
      Brows.push(bRow);
      added++;
      if (Math.max(0, normA2 - normB2) <= targetErr2) break;
    }
    if (added === 0 || Math.max(0, normA2 - normB2) <= targetErr2) break;
  }

  if (Brows.length === 0) {
    return { U: [], S: [], V: [], apxErr: 1 };
  }

  // Exact SVD of B = Qᵀ A (k × n)
  const { U: Ub, S: Sb, V: Vb } = svd(Brows, { fullMatrices: false });

  // Trim trailing singular values while keeping total relative Frobenius error <= tol
  let remErr2 = Math.max(0, normA2 - normB2);
  let r = Sb.length;
  while (r > 1 && remErr2 + Sb[r - 1] * Sb[r - 1] <= targetErr2) {
    remErr2 += Sb[r - 1] * Sb[r - 1];
    r--;
  }

  const k = Qcols.length;
  const U: number[][] = Array.from({ length: m }, (_, i) => {
    const outRow = new Array<number>(r).fill(0);
    for (let l = 0; l < r; l++) {
      let s = 0;
      for (let q = 0; q < k; q++) s += Qcols[q][i] * Ub[q][l];
      outRow[l] = s;
    }
    return outRow;
  });
  const S = Sb.slice(0, r);
  const V = Vb.map((row) => row.slice(0, r));

  // Compute exact relative Frobenius error ‖A - U diag(S) Vᵀ‖_F / ‖A‖_F
  let err2 = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      let approx = 0;
      for (let l = 0; l < r; l++) approx += U[i][l] * S[l] * V[j][l];
      const diff = rows[i][j] - approx;
      err2 += diff * diff;
    }
  }
  const apxErr = Math.sqrt(err2 / normA2);

  return { U, S, V, apxErr };
}

/** Complete an `m × k` orthonormal-column matrix to an `m × m` orthogonal matrix via Gram-Schmidt. */
function completeOrthBasis(cols: number[][], m: number): number[][] {
  const basis = cols.map((c) => c.slice());
  for (let trial = 0; trial < m && basis.length < m; trial++) {
    const v = new Array<number>(m).fill(0);
    v[trial] = 1;
    for (let pass = 0; pass < 2; pass++) {
      for (const b of basis) {
        let dot = 0;
        for (let i = 0; i < m; i++) dot += b[i] * v[i];
        for (let i = 0; i < m; i++) v[i] -= dot * b[i];
      }
    }
    let ss = 0;
    for (let i = 0; i < m; i++) ss += v[i] * v[i];
    const nrm = Math.sqrt(ss);
    if (nrm > 1e-12) {
      basis.push(v.map((x) => x / nrm));
    }
  }
  return Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => basis[j][i]));
}

/**
 * Generalized Singular Value Decomposition of a matrix pair `(A, B)` having the same number
 * of columns `n` (MATLAB `[U, V, X, C, S] = gsvd(A, B)`).
 *
 * Computes orthogonal `U` (`m × m`), orthogonal `V` (`p × p`), `X` (`n × n`), and non-negative
 * diagonal-structured `C` (`m × n`), `S` (`p × n`) such that:
 * - `A = U · C · Xᵀ`
 * - `B = V · S · Xᵀ`
 * - `Cᵀ · C + Sᵀ · S = I_k` (on the nonzero rank-`k` subspace of `[A; B]`)
 * - Generalized singular values are `c_i / s_i`.
 *
 * Implemented via Van Loan's SVD + CS-decomposition algorithm.
 *
 * @param A - Real `m × n` matrix.
 * @param B - Real `p × n` matrix (must have the same column count `n` as `A`).
 * @returns `{ U, V, X, C, S, generalizedSingularValues }`.
 */
export function gsvd(A: LinalgMatrixInput, B: LinalgMatrixInput): GsvdResult {
  const aRows = decompositionInputToNestedArray(A);
  const bRows = decompositionInputToNestedArray(B);
  const m = aRows.length;
  const p = bRows.length;
  const n = m > 0 ? aRows[0].length : p > 0 ? bRows[0].length : 0;

  for (let i = 0; i < m; i++) {
    if (aRows[i].length !== n) throw new TypeError('gsvd: A must be rectangular');
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(aRows[i][j])) throw new RangeError('gsvd: A has a non-finite entry');
    }
  }
  for (let i = 0; i < p; i++) {
    if (bRows[i].length !== n) {
      throw new RangeError(
        `gsvd: A (${m}×${n}) and B (${p}×${bRows[i].length}) must have the same number of columns`
      );
    }
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(bRows[i][j])) throw new RangeError('gsvd: B has a non-finite entry');
    }
  }
  if (n === 0) {
    return {
      U: completeOrthBasis([], m),
      V: completeOrthBasis([], p),
      X: [],
      C: Array.from({ length: m }, () => []),
      S: Array.from({ length: p }, () => []),
      generalizedSingularValues: [],
    };
  }

  // Step 1: Stack M = [A; B] ((m + p) × n) and compute its economy SVD: M = Q_M * diag(Sigma) * W^T
  const M: number[][] = [...aRows.map((r) => r.slice()), ...bRows.map((r) => r.slice())];
  const svdM = svd(M, { fullMatrices: false });
  const maxSig = svdM.S.length > 0 ? svdM.S[0] : 0;
  const rankTol = 1e-13 * Math.max(m + p, n) * maxSig;
  let k = 0;
  while (k < svdM.S.length && svdM.S[k] > rankTol) k++;

  if (k === 0) {
    return {
      U: completeOrthBasis([], m),
      V: completeOrthBasis([], p),
      X: completeOrthBasis([], n),
      C: Array.from({ length: m }, () => new Array<number>(n).fill(0)),
      S: Array.from({ length: p }, () => new Array<number>(n).fill(0)),
      generalizedSingularValues: [],
    };
  }

  // Q1 = Q_M[0:m, 0:k] (m × k), Q2 = Q_M[m:m+p, 0:k] (p × k), satisfying Q1ᵀ Q1 + Q2ᵀ Q2 = I_k
  const Q1: number[][] = Array.from({ length: m }, (_, i) => svdM.U[i].slice(0, k));
  const Q2: number[][] = Array.from({ length: p }, (_, i) => svdM.U[m + i].slice(0, k));

  // Step 2: CS decomposition of (Q1, Q2):
  // Compute SVD of Q1 = U1 * diag(c) * Z^T.
  // Because Q1^T Q1 + Q2^T Q2 = I_k, columns of Q2 * Z are mutually orthogonal with norms s_j = sqrt(1 - c_j^2)!
  // For numerical precision when c_j ≈ 1 (so s_j is tiny), we refine the small-s subspace via SVD of Q2 * Z_sub.
  const svd1 = svd(Q1, { fullMatrices: true });
  // Ensure Z is k × k orthogonal even when m < k
  const zCols0: number[][] = Array.from({ length: svd1.V[0].length }, (_, j) =>
    svd1.V.map((row) => row[j])
  );
  const Z = completeOrthBasis(zCols0, k);
  const Ucols: number[][] = Array.from({ length: svd1.U[0].length }, (_, j) =>
    svd1.U.map((row) => row[j])
  );

  // c_j = norm of column j of Q1 * Z (for j < min(m, k), equals svd1.S[j]; 0 for j >= m)
  const cVals = new Array<number>(k).fill(0);
  for (let j = 0; j < Math.min(m, k); j++) cVals[j] = Math.min(1, Math.max(0, svd1.S[j]));

  // Refine the subspace where c_j > 1/sqrt(2) by computing SVD of Q2 * Z_hi so small s_j are accurate!
  let hiEnd = 0;
  while (hiEnd < k && cVals[hiEnd] > Math.SQRT1_2) hiEnd++;

  // Compute P2 = Q2 * Z (p × k)
  const P2: number[][] = Array.from({ length: p }, (_, i) =>
    Array.from({ length: k }, (_, j) => {
      let s = 0;
      for (let t = 0; t < k; t++) s += Q2[i][t] * Z[t][j];
      return s;
    })
  );

  if (hiEnd > 0 && p > 0) {
    // Re-diagonalize the top `hiEnd` columns of P2 (which all have c_j ≈ large, small s_j)
    const P2hi: number[][] = Array.from({ length: p }, (_, i) => P2[i].slice(0, hiEnd));
    const svdHi = svd(P2hi, { fullMatrices: false });
    // Reverse order so s is ascending (c stays descending!)
    const rHi = svdHi.S.length;
    const revVCols: number[][] = [];
    for (let j = rHi - 1; j >= 0; j--) revVCols.push(svdHi.V.map((row) => row[j]));
    // Pad any nullspace columns of P2hi (where s = 0, c = 1) at the front!
    const nullCols: number[][] = [];
    if (revVCols.length < hiEnd) {
      const fullH = completeOrthBasis(revVCols, hiEnd);
      for (let j = revVCols.length; j < hiEnd; j++) {
        nullCols.push(fullH.map((row) => row[j]));
      }
    }
    const Hcols = [...nullCols, ...revVCols];
    const H: number[][] = Array.from({ length: hiEnd }, (_, i) =>
      Array.from({ length: hiEnd }, (_, j) => Hcols[j][i])
    );

    // Update Z[:, 0:hiEnd] = Z[:, 0:hiEnd] * H and P2[:, 0:hiEnd] = P2[:, 0:hiEnd] * H
    const Zold = Z.map((r) => r.slice(0, hiEnd));
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < hiEnd; j++) {
        let s = 0;
        for (let t = 0; t < hiEnd; t++) s += Zold[i][t] * H[t][j];
        Z[i][j] = s;
      }
    }
    const P2old = P2.map((r) => r.slice(0, hiEnd));
    for (let i = 0; i < p; i++) {
      for (let j = 0; j < hiEnd; j++) {
        let s = 0;
        for (let t = 0; t < hiEnd; t++) s += P2old[i][t] * H[t][j];
        P2[i][j] = s;
      }
    }
    // Recompute U[:, 0:hiEnd] from Q1 * Z[:, 0:hiEnd] (normalized) and exact cVals
    for (let j = 0; j < hiEnd; j++) {
      const col = new Array<number>(m).fill(0);
      let ss = 0;
      for (let i = 0; i < m; i++) {
        let s = 0;
        for (let t = 0; t < k; t++) s += Q1[i][t] * Z[t][j];
        col[i] = s;
        ss += s * s;
      }
      const nrm = Math.sqrt(ss);
      cVals[j] = nrm;
      if (nrm > 1e-14 && j < Ucols.length) {
        Ucols[j] = col.map((v) => v / nrm);
      }
    }
  }

  // Extract sVals and orthonormal V columns from P2
  const sVals = new Array<number>(k).fill(0);
  const Vcols: number[][] = new Array(k);
  const validVIdx: number[] = [];
  for (let j = 0; j < k; j++) {
    const col = P2.map((row) => row[j]);
    let ss = 0;
    for (let i = 0; i < p; i++) ss += col[i] * col[i];
    const nrm = Math.sqrt(ss);
    sVals[j] = nrm;
    if (nrm > 1e-13) {
      Vcols[j] = col.map((v) => v / nrm);
      validVIdx.push(j);
    }
  }
  // Complete V to p × p orthogonal basis, placing unit columns at indices where s_j > 0
  const usedVBasis: number[][] = validVIdx.map((j) => Vcols[j]);
  const fullVMat = completeOrthBasis(usedVBasis, p);
  // Map column j of V so V[:, vSlot[j]] matches P2[:, j] / sVals[j]!
  // Let's keep V columns ordered cleanly: for each j in 0..k-1 with valid Vcols[j], assign a distinct slot!
  const vSlot = new Array<number>(k).fill(-1);
  const VfinalCols: number[][] = [];
  for (let j = 0; j < k; j++) {
    if (sVals[j] > 1e-13 && VfinalCols.length < p) {
      // Re-orthogonalize against already-chosen VfinalCols for full precision
      const col = Vcols[j].slice();
      for (const prev of VfinalCols) {
        let dot = 0;
        for (let i = 0; i < p; i++) dot += prev[i] * col[i];
        for (let i = 0; i < p; i++) col[i] -= dot * prev[i];
      }
      let ss = 0;
      for (let i = 0; i < p; i++) ss += col[i] * col[i];
      const nrm = Math.sqrt(ss);
      if (nrm > 1e-12) {
        vSlot[j] = VfinalCols.length;
        VfinalCols.push(col.map((v) => v / nrm));
      }
    }
  }
  void fullVMat;
  const V = completeOrthBasis(VfinalCols, p);
  const U = completeOrthBasis(Ucols.slice(0, Math.min(m, k)), m);

  // Build C (m × n) and S (p × n) so U * C = Q1 * Z (padded with zeros) and V * S = Q2 * Z (padded)
  const C: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  const Smat: number[][] = Array.from({ length: p }, () => new Array<number>(n).fill(0));
  for (let j = 0; j < k; j++) {
    if (j < m) C[j][j] = cVals[j];
    if (vSlot[j] >= 0 && vSlot[j] < p) Smat[vSlot[j]][j] = sVals[j];
  }

  // Step 3: X = W * diag(Sigma) * Z (extended with remaining nullspace columns of W if k < n)
  // Notice: A = Q1 * diag(Sigma) * Wᵀ = (U * C[:, 0:k]) * Zᵀ * diag(Sigma) * Wᵀ = U * C * Xᵀ!
  const X: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < k; j++) {
      let s = 0;
      for (let t = 0; t < k; t++) s += svdM.V[i][t] * svdM.S[t] * Z[t][j];
      X[i][j] = s;
    }
  }
  if (k < n) {
    // Complete remaining columns of X with orthonormal nullspace of M
    const usedW = Array.from({ length: k }, (_, j) => svdM.V.map((r) => r[j]));
    const fullW = completeOrthBasis(usedW, n);
    for (let i = 0; i < n; i++) {
      for (let j = k; j < n; j++) X[i][j] = fullW[i][j];
    }
  }

  const generalizedSingularValues: number[] = [];
  for (let j = 0; j < k; j++) {
    const cj = cVals[j];
    const sj = sVals[j];
    generalizedSingularValues.push(sj === 0 ? (cj === 0 ? NaN : Infinity) : cj / sj);
  }

  return { U, V, X, C, S: Smat, generalizedSingularValues };
}

/**
 * Compute condition numbers of the eigenvalues of a square matrix `A` (MATLAB `condeig`).
 *
 * For each eigenvalue `λ_i` with unit right eigenvector `x_i` and unit left eigenvector `y_i`
 * (`y_iᴴ A = λ_i y_iᴴ`), the condition number is `s_i = 1 / |y_iᴴ x_i| >= 1` (`Infinity`
 * for defective eigenvalues where `y_iᴴ x_i = 0`).
 *
 * @param A - Square real matrix `n × n`.
 * @param options - Optional `{ fullOutput?: boolean }`.
 * @returns Array of condition numbers `number[]`, or {@link CondeigFullResult} when `fullOutput: true`.
 */
export function condeig(
  A: LinalgMatrixInput,
  options: CondeigOptions & { fullOutput: true }
): CondeigFullResult;
export function condeig(
  A: LinalgMatrixInput,
  options?: CondeigOptions & { fullOutput?: false }
): number[];
export function condeig(
  A: LinalgMatrixInput,
  options?: CondeigOptions
): number[] | CondeigFullResult;
export function condeig(
  A: LinalgMatrixInput,
  options: CondeigOptions = {}
): number[] | CondeigFullResult {
  const res = eig(A, { left: true, right: true, vectorLayout: 'rows' });
  const n = res.values.length;
  const leftRe = res.leftVectors ?? [];
  const leftIm = res.leftVectorsIm ?? [];
  const conds = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    const xr = res.vectors[i];
    const xi = res.vectorsIm[i];
    const yr = leftRe[i];
    const yi = leftIm[i];
    // Compute complex Hermitian inner product y^H x = sum_k conj(y_k) * x_k
    let ipRe = 0;
    let ipIm = 0;
    let nx2 = 0;
    let ny2 = 0;
    for (let k = 0; k < n; k++) {
      ipRe += yr[k] * xr[k] + yi[k] * xi[k];
      ipIm += yr[k] * xi[k] - yi[k] * xr[k];
      nx2 += xr[k] * xr[k] + xi[k] * xi[k];
      ny2 += yr[k] * yr[k] + yi[k] * yi[k];
    }
    const denom = Math.hypot(ipRe, ipIm);
    const scale = Math.sqrt(nx2 * ny2);
    if (scale === 0 || denom <= 1e-15 * scale) {
      conds[i] = Infinity;
    } else {
      conds[i] = Math.max(1, scale / denom);
    }
  }

  if (options.fullOutput) {
    return {
      values: res.values,
      vectors: res.vectors,
      vectorsIm: res.vectorsIm,
      conditionNumbers: conds,
    };
  }
  return conds;
}

/**
 * Compute `k` selected eigenvalues and eigenvectors of a square matrix `A`
 * (MATLAB `eigs(A, k, sigma)`).
 *
 * Supports selection by:
 * - `'largestabs'` / `'LM'` (default): `k` eigenvalues of largest magnitude
 * - `'smallestabs'` / `'SM'`: `k` eigenvalues of smallest magnitude
 * - `'largestreal'` / `'LR'`: `k` eigenvalues with largest real part
 * - `'smallestreal'` / `'SR'`: `k` eigenvalues with smallest real part
 * - `'largestimag'` / `'LI'`: `k` eigenvalues with largest imaginary part
 * - `'smallestimag'` / `'SI'`: `k` eigenvalues with smallest imaginary part
 * - numeric shift `sigma`: `k` eigenvalues closest to `sigma` (computed via shift-invert when `A - sigma I` is nonsingular!)
 *
 * @param A - Square real matrix `n × n`.
 * @param k - Number of eigenvalues to return (default `Math.min(6, n)`).
 * @param sigma - Selection criterion or numeric target shift (default `'largestabs'`).
 * @param options - Optional `{ computeVectors?: boolean }`.
 * @returns `{ values, vectors, vectorsIm }` with column eigenvectors (`n × k`).
 */
export function eigsK(
  A: LinalgMatrixInput,
  k?: number,
  sigma: EigsSigma = 'largestabs',
  options: EigsKOptions = {}
): EigsKResult {
  const rows = decompositionInputToNestedArray(A);
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    if (rows[i].length !== n) {
      throw notSquareError(`eigsK: matrix must be square (got ${n}×${rows[i].length})`);
    }
  }
  const targetK = k === undefined ? Math.min(6, n) : k;
  if (!Number.isInteger(targetK) || targetK < 0 || targetK > n) {
    throw new RangeError(`eigsK: k must be an integer in [0, ${n}] (got ${targetK})`);
  }
  if (n === 0 || targetK === 0) {
    return { values: [], vectors: [], vectorsIm: [] };
  }

  const computeVectors = options.computeVectors ?? true;
  let fullEig: ReturnType<typeof eig>;

  // If numeric shift `sigma` is requested and (A - sigma I) is nonsingular, solve via shift-invert
  // for enhanced accuracy near `sigma`, otherwise fall back cleanly to direct `eig(A)`.
  if (typeof sigma === 'number') {
    if (!Number.isFinite(sigma)) {
      throw new RangeError('eigsK: numeric shift sigma must be finite');
    }
    const shifted = rows.map((r, i) => r.map((v, j) => (i === j ? v - sigma : v)));
    let usedShiftInvert = false;
    try {
      const fac = lu(shifted);
      const invShifted: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      const e = new Float64Array(n);
      let ok = true;
      for (let col = 0; col < n; col++) {
        e[col] = 1;
        const sol = luSolve(fac, e);
        e[col] = 0;
        for (let r = 0; r < n; r++) {
          if (!Number.isFinite(sol[r])) ok = false;
          invShifted[r][col] = sol[r];
        }
      }
      if (ok) {
        const invEig = eig(invShifted, { computeVectors, vectorLayout: 'rows' });
        // λ = sigma + 1 / μ
        const vals = invEig.values.map((mu) => {
          const d2 = mu.re * mu.re + mu.im * mu.im;
          if (d2 === 0) return { re: Infinity, im: 0 };
          return { re: sigma + mu.re / d2, im: -mu.im / d2 };
        });
        fullEig = { ...invEig, values: vals };
        usedShiftInvert = true;
      } else {
        fullEig = eig(rows, { computeVectors, vectorLayout: 'rows' });
      }
    } catch {
      fullEig = eig(rows, { computeVectors, vectorLayout: 'rows' });
    }
    void usedShiftInvert;
  } else {
    fullEig = eig(rows, { computeVectors, vectorLayout: 'rows' });
  }

  const indices = Array.from({ length: n }, (_, i) => i);
  const score = (i: number): number => {
    const v = fullEig.values[i];
    if (typeof sigma === 'number') {
      return -Math.hypot(v.re - sigma, v.im); // closest to sigma first
    }
    switch (sigma) {
      case 'largestabs':
      case 'LM':
        return Math.hypot(v.re, v.im);
      case 'smallestabs':
      case 'SM':
        return -Math.hypot(v.re, v.im);
      case 'largestreal':
      case 'LR':
        return v.re;
      case 'smallestreal':
      case 'SR':
        return -v.re;
      case 'largestimag':
      case 'LI':
        return v.im;
      case 'smallestimag':
      case 'SI':
        return -v.im;
      default:
        throw new TypeError(`eigsK: invalid sigma "${String(sigma)}"`);
    }
  };

  // Validate sigma before sorting
  score(0);
  indices.sort((a, b) => score(b) - score(a));
  const picked = indices.slice(0, targetK);

  const values = picked.map((idx) => fullEig.values[idx]);
  const vectors = computeVectors
    ? Array.from({ length: n }, (_, r) => picked.map((idx) => fullEig.vectors[idx][r]))
    : [];
  const vectorsIm = computeVectors
    ? Array.from({ length: n }, (_, r) => picked.map((idx) => fullEig.vectorsIm[idx][r]))
    : [];

  return { values, vectors, vectorsIm };
}
