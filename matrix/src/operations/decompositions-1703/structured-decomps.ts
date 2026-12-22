/**
 * Structured Decompositions & Balancing (#1703)
 *
 * Implements:
 * - {@link balance} — MATLAB / SciPy matrix balancing (`[T, B] = balance(A)` and `'noperm'`)
 * - {@link bunchKaufman} / {@link BunchKaufmanDecomposition} — Bunch–Kaufman pivoted `L D Lᵀ` / `U D Uᵀ`
 * - {@link coreNilpotentDecomposition} / {@link CoreNilpotentDecomposition} — Mathematica Core–Nilpotent `A = C + N`
 * - {@link clarksonWoodruffTransform} / {@link clarkson_woodruff_transform} — SciPy CountSketch `S A`
 * - {@link jordanDecomposition} / {@link JordanDecomposition} — Mathematica Jordan normal form with defective-cluster snapping
 * - {@link decomposition} / {@link MatrixDecomposition} — MATLAB reusable matrix decomposition object
 *
 * @packageDocumentation
 */

import { createSeededRng } from '@danielsimonjr/mathts-core';
import { NumericError, notSquareError } from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix } from '../../types/DenseMatrix.js';
import { decompositionInputToNestedArray } from '../as-packed.js';
import { balanceForEig, eig } from '../eigen/eig.js';
import { matrixSchur } from '../eigen/schur.js';
import { qr } from '../qr/qr.js';
import { lstsq } from '../svd/lstsq.js';
import { cholesky } from '../triangular/cholesky.js';
import { condest } from '../triangular/condest.js';
import { lu, luSolve, type LUResult } from '../triangular/lu.js';
import { choSolve, type LinalgMatrixInput } from './cholesky-ext.js';
import { ordschur } from './schur-reorder.js';

/** Options for {@link balance}. */
export interface BalanceOptions {
  /** When `true`, perform diagonal power-of-2 scaling only without permutation (MATLAB `'noperm'`). */
  noperm?: boolean;
  /** SciPy alias: when `false`, disables permutation (default `true`). */
  permute?: boolean;
  /** When `false`, disables diagonal scaling (default `true`). */
  scale?: boolean;
}

/** Result of {@link balance} (MATLAB `[T, B] = balance(A)`): `B = T⁻¹ A T`. */
export interface BalanceResult {
  /** Balanced matrix `B` similar to `A` (`B = T⁻¹ A T`). */
  B: number[][];
  /** Similarity transformation matrix `T` (`A T = T B`). */
  T: number[][];
  /** Power-of-2 diagonal scaling factors in permuted order. */
  scale: number[];
  /** Permutation array: row `i` of `B` comes from row `perm[i]` of `A`. */
  perm: number[];
}

/** Options for {@link bunchKaufman}. */
export interface BunchKaufmanOptions {
  /** When `true`, compute upper-triangular form `P A Pᵀ = U D Uᵀ` (default `false` -> `L D Lᵀ`). */
  upper?: boolean;
}

/** Result of {@link bunchKaufman} / {@link BunchKaufmanDecomposition}. */
export interface BunchKaufmanResult {
  /** Unit lower-triangular factor `L` (present when `upper === false`, default). */
  L?: number[][];
  /** Unit upper-triangular factor `U` (present when `upper === true`). */
  U?: number[][];
  /** Symmetric block-diagonal factor `D` with 1×1 and 2×2 blocks. */
  D: number[][];
  /** Permutation array `perm` such that `(P A Pᵀ)[i][j] = A[perm[i]][perm[j]]`. */
  perm: number[];
  /** Explicit permutation matrix `P` (`P[i][perm[i]] = 1`). */
  P: number[][];
}

/** Result of {@link coreNilpotentDecomposition} / {@link CoreNilpotentDecomposition}. */
export interface CoreNilpotentResult {
  /** Core (group-invertible) part `C` (`rank(C) = rank(C²)`). */
  C: number[][];
  /** Nilpotent part `N` (`N^index = 0`), commuting and orthogonal (`C N = N C = 0`, `C + N = A`). */
  N: number[][];
  /** Nilpotency index `k >= 0` (smallest `k` with `N^k = 0`). */
  index: number;
}

/** Options for {@link clarksonWoodruffTransform}. */
export interface ClarksonWoodruffOptions {
  /** Deterministic seed for the CountSketch hash & signs (default `0x1337c0de`). */
  seed?: number;
}

/** Result of {@link jordanDecomposition} / {@link JordanDecomposition}: `A = P J P⁻¹`. */
export interface JordanDecompositionResult {
  /** Generalized eigenvector basis matrix `P` (`A P = P J`). */
  P: number[][];
  /** Jordan normal form matrix `J` (eigenvalues on diagonal, 1s on superdiagonal within Jordan blocks). */
  J: number[][];
}

/** Supported decomposition types for {@link decomposition} / {@link MatrixDecomposition}. */
export type DecompositionType = 'auto' | 'diagonal' | 'triangular' | 'chol' | 'ldl' | 'lu' | 'qr';

/** Options for {@link decomposition}. */
export interface DecompositionOptions {
  /** Hint for triangular form when `type === 'triangular'`: `'upper'` or `'lower'`. */
  triangular?: 'upper' | 'lower';
}

const BALANCE_SCALE_LIMIT = 2 ** 200;

/**
 * Balance a square matrix `A` by exact power-of-2 diagonal scaling and optional similarity
 * permutation (MATLAB `[T, B] = balance(A)` / `balance(A, 'noperm')` / SciPy `matrix_balance`).
 *
 * Satisfies `B = T⁻¹ A T` (equivalently `A T = T B`) with equal eigenvalues.
 *
 * @param A - Square real matrix `n × n`.
 * @param opts - Optional `'noperm'` string or {@link BalanceOptions}.
 * @returns `{ B, T, scale, perm }`.
 */
export function balance(A: LinalgMatrixInput, opts?: 'noperm' | BalanceOptions): BalanceResult {
  const rows = decompositionInputToNestedArray(A);
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    if (rows[i].length !== n) {
      throw notSquareError(`balance: matrix must be square (got ${n}×${rows[i].length})`);
    }
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(rows[i][j])) {
        throw new RangeError(`balance: non-finite entry at (${i}, ${j})`);
      }
    }
  }
  if (n === 0) return { B: [], T: [], scale: [], perm: [] };

  let doPerm = true;
  let doScale = true;
  if (typeof opts === 'string') {
    if (opts !== 'noperm') {
      throw new TypeError(`balance: unknown option "${opts}" (expected 'noperm')`);
    }
    doPerm = false;
  } else if (opts !== undefined) {
    if (opts.noperm === true || opts.permute === false) doPerm = false;
    if (opts.scale === false) doScale = false;
  }

  let perm: number[];
  let scale: number[];

  if (doPerm && doScale) {
    const eb = balanceForEig(rows);
    perm = eb.perm;
    scale = eb.scale;
  } else if (doPerm && !doScale) {
    const eb = balanceForEig(rows);
    perm = eb.perm;
    scale = new Array<number>(n).fill(1);
  } else if (!doPerm && doScale) {
    perm = Array.from({ length: n }, (_, i) => i);
    scale = new Array<number>(n).fill(1);
    for (let changed = true; changed;) {
      changed = false;
      for (let i = 0; i < n; i++) {
        let c = 0;
        let r = 0;
        for (let j = 0; j < n; j++) {
          if (j === i) continue;
          c += Math.abs(rows[j][i] * (scale[i] / scale[j]));
          r += Math.abs(rows[i][j] * (scale[j] / scale[i]));
        }
        if (c === 0 || r === 0) continue;
        const sum = c + r;
        let f = 1;
        while (c < r / 2 && scale[i] * f < BALANCE_SCALE_LIMIT) {
          c *= 2;
          r /= 2;
          f *= 2;
        }
        while (c >= r * 2 && scale[i] * f > 1 / BALANCE_SCALE_LIMIT) {
          c /= 2;
          r *= 2;
          f /= 2;
        }
        if (c + r < 0.95 * sum) {
          scale[i] *= f;
          changed = true;
        }
      }
    }
  } else {
    perm = Array.from({ length: n }, (_, i) => i);
    scale = new Array<number>(n).fill(1);
  }

  // B[i][j] = A[perm[i]][perm[j]] * scale[j] / scale[i]
  // T[perm[j]][j] = scale[j]  =>  (A T)[r][j] = A[r][perm[j]] * scale[j],
  //   (T B)[perm[i]][j] = scale[i] * B[i][j] = A[perm[i]][perm[j]] * scale[j]  =>  A T = T B!
  const B: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => rows[perm[i]][perm[j]] * (scale[j] / scale[i]))
  );
  const T: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let j = 0; j < n; j++) {
    T[perm[j]][j] = scale[j];
  }

  return { B, T, scale, perm };
}

/**
 * Bunch–Kaufman symmetric indefinite decomposition (`P A Pᵀ = L D Lᵀ`, or `U D Uᵀ` when
 * `options.upper === true`) (Mathematica `BunchKaufmanDecomposition` / LAPACK `dsytrf`).
 *
 * Handles positive-definite, indefinite, and singular/zero-column symmetric matrices using
 * standard Bunch–Kaufman partial pivoting (`α = (1 + √17) / 8`) with 1×1 and 2×2 diagonal blocks.
 *
 * @param A - Square symmetric real matrix `n × n`.
 * @param options - Optional `{ upper?: boolean }`.
 * @returns `{ L?, U?, D, perm, P }`.
 */
export function bunchKaufman(
  A: LinalgMatrixInput,
  options: BunchKaufmanOptions = {}
): BunchKaufmanResult {
  const upper = options.upper ?? false;
  const rows = decompositionInputToNestedArray(A);
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    if (rows[i].length !== n) {
      throw notSquareError(`bunchKaufman: matrix must be square (got ${n}×${rows[i].length})`);
    }
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(rows[i][j])) {
        throw new RangeError(`bunchKaufman: non-finite entry at (${i}, ${j})`);
      }
    }
  }
  if (n === 0) {
    return upper ? { U: [], D: [], perm: [], P: [] } : { L: [], D: [], perm: [], P: [] };
  }

  // If upper is requested, reverse indices (J A J), factor lower L D Lᵀ, then reverse back -> U D Uᵀ!
  if (upper) {
    const revA = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => rows[n - 1 - i][n - 1 - j])
    );
    const low = bunchKaufman(revA, { upper: false });
    const Llow = low.L!;
    const Dlow = low.D;
    const U: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => Llow[n - 1 - i][n - 1 - j])
    );
    const D: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => Dlow[n - 1 - i][n - 1 - j])
    );
    const perm = Array.from({ length: n }, (_, i) => n - 1 - low.perm[n - 1 - i]);
    const P: number[][] = Array.from({ length: n }, (_, i) => {
      const r = new Array<number>(n).fill(0);
      r[perm[i]] = 1;
      return r;
    });
    return { U, D, perm, P };
  }

  const W: number[][] = rows.map((r) => r.slice());
  // Symmetrize from lower triangle for consistency
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      const avg = 0.5 * (W[i][j] + W[j][i]);
      W[i][j] = avg;
      W[j][i] = avg;
    }
  }

  const L: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const D: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const perm = Array.from({ length: n }, (_, i) => i);

  const swap = (a: number, b: number): void => {
    if (a === b) return;
    [perm[a], perm[b]] = [perm[b], perm[a]];
    [W[a], W[b]] = [W[b], W[a]];
    for (let i = 0; i < n; i++) [W[i][a], W[i][b]] = [W[i][b], W[i][a]];
    [L[a], L[b]] = [L[b], L[a]];
  };

  const alpha = (1 + Math.sqrt(17)) / 8;
  let k = 0;
  while (k < n) {
    if (k === n - 1) {
      L[k][k] = 1;
      D[k][k] = W[k][k];
      k += 1;
      continue;
    }

    const w1 = Math.abs(W[k][k]);
    let r = k + 1;
    let lambda = Math.abs(W[k + 1][k]);
    for (let i = k + 2; i < n; i++) {
      const val = Math.abs(W[i][k]);
      if (val > lambda) {
        lambda = val;
        r = i;
      }
    }

    if (w1 === 0 && lambda === 0) {
      // Zero column/row in remaining Schur complement (singular symmetric matrix)
      L[k][k] = 1;
      D[k][k] = 0;
      k += 1;
      continue;
    }

    let use1x1 = true;
    let swapWith = -1;
    if (lambda !== 0 && w1 < alpha * lambda) {
      let sigma = 0;
      for (let i = k; i < n; i++) {
        if (i !== r) sigma = Math.max(sigma, Math.abs(W[i][r]));
      }
      if (w1 * sigma < alpha * lambda * lambda) {
        if (Math.abs(W[r][r]) >= alpha * sigma) {
          swapWith = r;
        } else {
          use1x1 = false;
          swapWith = r;
        }
      }
    }

    if (use1x1) {
      if (swapWith >= 0) swap(k, swapWith);
      const d = W[k][k];
      L[k][k] = 1;
      D[k][k] = d;
      if (d !== 0) {
        for (let i = k + 1; i < n; i++) L[i][k] = W[i][k] / d;
        for (let i = k + 1; i < n; i++) {
          for (let j = k + 1; j < n; j++) {
            W[i][j] -= L[i][k] * d * L[j][k];
          }
        }
      }
      k += 1;
    } else {
      swap(k + 1, swapWith);
      const a = W[k][k];
      const bVal = W[k][k + 1];
      const cVal = W[k + 1][k];
      const dd = W[k + 1][k + 1];
      const det = a * dd - bVal * cVal;
      D[k][k] = a;
      D[k][k + 1] = bVal;
      D[k + 1][k] = cVal;
      D[k + 1][k + 1] = dd;
      L[k][k] = 1;
      L[k + 1][k + 1] = 1;

      if (det !== 0) {
        for (let i = k + 2; i < n; i++) {
          const wi0 = W[i][k];
          const wi1 = W[i][k + 1];
          L[i][k] = (dd * wi0 - bVal * wi1) / det;
          L[i][k + 1] = (-cVal * wi0 + a * wi1) / det;
        }
        for (let i = k + 2; i < n; i++) {
          for (let j = k + 2; j < n; j++) {
            const li0 = L[i][k];
            const li1 = L[i][k + 1];
            const lj0 = L[j][k];
            const lj1 = L[j][k + 1];
            W[i][j] -= li0 * (a * lj0 + bVal * lj1) + li1 * (cVal * lj0 + dd * lj1);
          }
        }
      }
      k += 2;
    }
  }

  const P: number[][] = Array.from({ length: n }, (_, i) => {
    const row = new Array<number>(n).fill(0);
    row[perm[i]] = 1;
    return row;
  });

  return { L, D, perm, P };
}

/** Mathematica PascalCase alias of {@link bunchKaufman}. */
export const BunchKaufmanDecomposition = bunchKaufman;

/** Dense matrix product `A * B`. */
function mulMat(A: readonly (readonly number[])[], B: readonly (readonly number[])[]): number[][] {
  const m = A.length;
  const k = B.length;
  const n = k > 0 ? B[0].length : 0;
  const C: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < m; i++) {
    for (let p = 0; p < k; p++) {
      const aip = A[i][p];
      if (aip === 0) continue;
      for (let j = 0; j < n; j++) C[i][j] += aip * B[p][j];
    }
  }
  return C;
}

/**
 * Solve the triangular Sylvester equation `T11 * X - X * T22 = -T12` where `T11` (`r × r`) is
 * nonsingular quasi-upper-triangular and `T22` (`q × q`) is strictly upper-triangular (nilpotent!).
 *
 * Because `T22` is strictly upper triangular, column `j` of `X` satisfies:
 * `T11 * X[:, j] = -T12[:, j] + sum_{k=0}^{j-1} X[:, k] * T22[k, j]`,
 * solved cleanly column-by-column using `lu(T11)`!
 */
function solveCoreNilpotentSylvester(
  T11: number[][],
  T12: number[][],
  T22: number[][]
): number[][] {
  const r = T11.length;
  const q = T22.length;
  const X: number[][] = Array.from({ length: r }, () => new Array<number>(q).fill(0));
  if (r === 0 || q === 0) return X;
  const fac = lu(T11);
  const rhs = new Float64Array(r);
  for (let j = 0; j < q; j++) {
    for (let i = 0; i < r; i++) {
      let s = -T12[i][j];
      for (let k = 0; k < j; k++) s += X[i][k] * T22[k][j];
      rhs[i] = s;
    }
    const sol = luSolve(fac, rhs);
    for (let i = 0; i < r; i++) X[i][j] = sol[i];
  }
  return X;
}

/**
 * Core–Nilpotent decomposition of a square matrix `A` (Mathematica `CoreNilpotentDecomposition`).
 *
 * Computes `{ C, N, index }` such that:
 * - `A = C + N`
 * - `C · N = N · C = 0`
 * - `N` is nilpotent (`N^index = 0`)
 * - `C` is the core part (`rank(C) = rank(C²)`).
 *
 * Uses real Schur factorization + `ordschur` to separate nonzero eigenvalues from zero eigenvalues,
 * followed by exact Sylvester block-diagonalization (`S = [[I_r, X], [0, I_q]]`).
 *
 * @param A - Square real matrix `n × n`.
 * @param tol - Optional zero-eigenvalue tolerance (defaults to `1e-10 * max(1, ‖A‖_F)`).
 * @returns `{ C, N, index }`.
 */
export function coreNilpotentDecomposition(
  A: LinalgMatrixInput,
  tol?: number
): CoreNilpotentResult {
  const rows = decompositionInputToNestedArray(A);
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    if (rows[i].length !== n) {
      throw notSquareError(
        `coreNilpotentDecomposition: matrix must be square (got ${n}×${rows[i].length})`
      );
    }
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(rows[i][j])) {
        throw new RangeError(`coreNilpotentDecomposition: non-finite entry at (${i}, ${j})`);
      }
    }
  }
  if (n === 0) return { C: [], N: [], index: 0 };

  let normF2 = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) normF2 += rows[i][j] * rows[i][j];
  }
  const normF = Math.sqrt(normF2);
  if (normF === 0) {
    return {
      C: rows.map((r) => r.slice()),
      N: rows.map((r) => r.slice()),
      index: 0,
    };
  }
  const zTol = tol ?? 1e-10 * Math.max(1, normF);

  const { Q: U0, T: T0 } = matrixSchur(rows);
  const u0Arr = U0.toArray();
  const t0Arr = T0.toArray();
  const { U, T } = ordschur(u0Arr, t0Arr, (ev) => Math.hypot(ev.re, ev.im) > zTol);

  // Count leading nonzero-eigenvalue block size `r`
  let r = 0;
  while (r < n) {
    if (r + 1 < n && Math.abs(T[r + 1][r]) > 1e-13 * Math.max(1, normF)) {
      const tr = 0.5 * (T[r][r] + T[r + 1][r + 1]);
      const diff = 0.5 * (T[r][r] - T[r + 1][r + 1]);
      const disc = diff * diff + T[r][r + 1] * T[r + 1][r];
      const mag =
        disc < 0
          ? Math.hypot(tr, Math.sqrt(-disc))
          : Math.max(Math.abs(tr + Math.sqrt(disc)), Math.abs(tr - Math.sqrt(disc)));
      if (mag > zTol) {
        r += 2;
        continue;
      }
      break;
    }
    if (Math.abs(T[r][r]) > zTol) {
      r += 1;
    } else {
      break;
    }
  }

  const q = n - r;
  if (q === 0) {
    // Nonsingular: C = A, N = 0, index = 0
    return {
      C: rows.map((row) => row.slice()),
      N: Array.from({ length: n }, () => new Array<number>(n).fill(0)),
      index: 0,
    };
  }
  if (r === 0) {
    // Purely nilpotent: C = 0, N = A
    const idx = computeNilpotencyIndex(rows, zTol);
    return {
      C: Array.from({ length: n }, () => new Array<number>(n).fill(0)),
      N: rows.map((row) => row.slice()),
      index: idx,
    };
  }

  const T11 = Array.from({ length: r }, (_, i) => T[i].slice(0, r));
  const T12 = Array.from({ length: r }, (_, i) => T[i].slice(r, n));
  const T22 = Array.from({ length: q }, (_, i) =>
    Array.from({ length: q }, (_, j) => (j > i ? T[r + i][r + j] : 0))
  );

  // Solve T11 * X - X * T22 = -T12; then S = [[I_r, X], [0, I_q]], S^-1 = [[I_r, -X], [0, I_q]]
  // satisfies S^-1 * T * S = blockDiag(T11, T22).
  // Core part:      C = U * S * blockDiag(T11, 0) * S^-1 * U^T
  // Nilpotent part: N = U * S * blockDiag(0, T22) * S^-1 * U^T
  const X = solveCoreNilpotentSylvester(T11, T12, T22);

  // Notice:
  //   S * blockDiag(T11, 0) * S^-1 = [[T11, -T11 * X], [0, 0]]
  //   S * blockDiag(0, T22) * S^-1 = [[0,   X * T22],  [0, T22]]
  const negT11X = mulMat(T11, X).map((row) => row.map((v) => -v));
  const XT22 = mulMat(X, T22);

  const Cmid: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const Nmid: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < r; i++) {
    for (let j = 0; j < r; j++) Cmid[i][j] = T11[i][j];
    for (let j = 0; j < q; j++) {
      Cmid[i][r + j] = negT11X[i][j];
      Nmid[i][r + j] = XT22[i][j];
    }
  }
  for (let i = 0; i < q; i++) {
    for (let j = 0; j < q; j++) Nmid[r + i][r + j] = T22[i][j];
  }

  const Ut = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => U[j][i]));
  const C = mulMat(mulMat(U, Cmid), Ut);
  const N = mulMat(mulMat(U, Nmid), Ut);
  const index = computeNilpotencyIndex(N, zTol);
  return { C, N, index };
}

/** Smallest integer `k >= 0` such that `‖N^k‖_F <= tol`. */
function computeNilpotencyIndex(N: number[][], tol: number): number {
  const n = N.length;
  let cur = N.map((r) => r.slice());
  for (let k = 1; k <= n; k++) {
    let ss = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) ss += cur[i][j] * cur[i][j];
    }
    if (Math.sqrt(ss) <= tol) return k;
    cur = mulMat(cur, N);
  }
  return n;
}

/** Mathematica PascalCase alias of {@link coreNilpotentDecomposition}. */
export const CoreNilpotentDecomposition = coreNilpotentDecomposition;

/**
 * Apply the Clarkson–Woodruff CountSketch transform `S · A` (matching
 * `scipy.linalg.clarkson_woodruff_transform`).
 *
 * Each row `i` of `A` is hashed uniformly to a target row `h(i) ∈ [0, sketchSize)`
 * with a random Rademacher sign `s(i) ∈ {-1, +1}` and added to output row `h(i)` in
 * `O(m · n)` time without materializing `S`.
 *
 * @param A - Input `m × n` matrix.
 * @param sketchSize - Number of output rows `k > 0`.
 * @param options - Optional `{ seed?: number }` for deterministic output.
 * @returns Sketched `sketchSize × n` matrix `S · A`.
 */
export function clarksonWoodruffTransform(
  A: LinalgMatrixInput,
  sketchSize: number,
  options: ClarksonWoodruffOptions = {}
): number[][] {
  if (!Number.isInteger(sketchSize) || sketchSize < 1) {
    throw new RangeError(
      `clarksonWoodruffTransform: sketchSize must be a positive integer (got ${sketchSize})`
    );
  }
  const rows = decompositionInputToNestedArray(A);
  const m = rows.length;
  const n = m > 0 ? rows[0].length : 0;
  for (let i = 0; i < m; i++) {
    if (rows[i].length !== n) {
      throw new TypeError('clarksonWoodruffTransform: input matrix must be rectangular');
    }
  }

  const out: number[][] = Array.from({ length: sketchSize }, () => new Array<number>(n).fill(0));
  if (m === 0 || n === 0) return out;

  const rng = createSeededRng(options.seed ?? 0x1337c0de);
  for (let i = 0; i < m; i++) {
    const targetRow = rng.nextInt(sketchSize);
    const sign = rng.next() < 0.5 ? -1 : 1;
    const src = rows[i];
    const dst = out[targetRow];
    for (let j = 0; j < n; j++) {
      dst[j] += sign * src[j];
    }
  }
  return out;
}

/** SciPy snake_case alias of {@link clarksonWoodruffTransform}. */
export const clarkson_woodruff_transform = clarksonWoodruffTransform;

/** RREF nullspace basis of a square `n × n` matrix `M`. */
function jordanNullSpace(M: number[][], n: number): number[][] {
  const R = M.map((r) => r.slice());
  let maxAbs = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) maxAbs = Math.max(maxAbs, Math.abs(R[i][j]));
  }
  const eps = 1e-9 * Math.max(1, maxAbs);
  const pivotCols: number[] = [];
  let row = 0;
  for (let col = 0; col < n && row < n; col++) {
    let best = row;
    for (let r = row + 1; r < n; r++) {
      if (Math.abs(R[r][col]) > Math.abs(R[best][col])) best = r;
    }
    if (Math.abs(R[best][col]) <= eps) continue;
    [R[row], R[best]] = [R[best], R[row]];
    const piv = R[row][col];
    for (let c = 0; c < n; c++) R[row][c] /= piv;
    for (let r = 0; r < n; r++) {
      if (r === row) continue;
      const f = R[r][col];
      if (f !== 0) for (let c = 0; c < n; c++) R[r][c] -= f * R[row][c];
    }
    pivotCols.push(col);
    row++;
  }
  const basis: number[][] = [];
  for (let free = 0; free < n; free++) {
    if (pivotCols.includes(free)) continue;
    const v = new Array<number>(n).fill(0);
    v[free] = 1;
    pivotCols.forEach((pc, r) => {
      v[pc] = -R[r][free];
    });
    basis.push(v);
  }
  return basis;
}

/** Extend `span` with independent vectors from `candidates` using re-orthogonalized MGS. */
function jordanExtendIndependent(span: number[][], candidates: number[][]): number[][] {
  const ortho: number[][] = [];
  const tryAdd = (v: number[], keep: boolean): boolean => {
    const w = v.slice();
    const norm0 = Math.hypot(...w);
    if (norm0 === 0) return false;
    for (let pass = 0; pass < 2; pass++) {
      for (const q of ortho) {
        let dot = 0;
        for (let i = 0; i < w.length; i++) dot += q[i] * w[i];
        for (let i = 0; i < w.length; i++) w[i] -= dot * q[i];
      }
    }
    const nrm = Math.hypot(...w);
    if (nrm <= 1e-8 * norm0) return false;
    ortho.push(w.map((x) => x / nrm));
    return keep;
  };
  for (const v of span) tryAdd(v, false);
  const added: number[][] = [];
  for (const v of candidates) if (tryAdd(v, true)) added.push(v);
  return added;
}

/** Apply `M^times * v`. */
function jordanApplyPower(M: number[][], v: number[], times: number): number[] {
  let cur = v.slice();
  const n = M.length;
  for (let t = 0; t < times; t++) {
    const next = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < n; j++) s += M[i][j] * cur[j];
      next[i] = s;
    }
    cur = next;
  }
  return cur;
}

/**
 * Compute the Jordan decomposition `A = P · J · P⁻¹` (Mathematica `JordanDecomposition`).
 *
 * Uses defective-aware eigenvalue clustering (tolerance scaled for multiplicity `O(eps^(1/m))`),
 * cluster-mean refinement, and exact integer/half-integer snapping when `(A - λ_snap I)` loses rank,
 * avoiding floating-point splitting of defective eigenvalues (e.g. `4` splitting into `3.99999997`
 * and `4.00000003`).
 *
 * @param A - Square real matrix `n × n`.
 * @returns `{ P, J }` such that `A · P = P · J`.
 */
export function jordanDecomposition(A: LinalgMatrixInput): JordanDecompositionResult {
  const rows = decompositionInputToNestedArray(A);
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    if (rows[i].length !== n) {
      throw notSquareError(
        `jordanDecomposition: matrix must be square (got ${n}×${rows[i].length})`
      );
    }
  }
  if (n === 0) return { P: [], J: [] };

  let normInf = 0;
  let allIntegerEntries = true;
  for (let i = 0; i < n; i++) {
    let rowSum = 0;
    for (let j = 0; j < n; j++) {
      const v = rows[i][j];
      if (!Number.isFinite(v)) {
        throw new RangeError(`jordanDecomposition: non-finite entry at (${i}, ${j})`);
      }
      rowSum += Math.abs(v);
      if (!Number.isInteger(v)) allIntegerEntries = false;
    }
    normInf = Math.max(normInf, rowSum);
  }

  const { values, vectors } = eig(rows, { computeVectors: true });

  // Cluster eigenvalues using a defective-aware radius (a 2x2/3x3 Jordan block perturbs
  // eigenvalues by O(eps^(1/2)) ≈ 1.5e-8 or O(eps^(1/3)) ≈ 6e-6).
  const clusterTol = 1e-4 * Math.max(1, normInf);
  const clusters: Array<{ sum: number; indices: number[] }> = [];
  for (let i = 0; i < n; i++) {
    const re = values[i].re;
    let placed = false;
    for (const c of clusters) {
      const mean = c.sum / c.indices.length;
      if (Math.abs(mean - re) <= clusterTol) {
        c.sum += re;
        c.indices.push(i);
        placed = true;
        break;
      }
    }
    if (!placed) clusters.push({ sum: re, indices: [i] });
  }

  // Refine each cluster eigenvalue via its arithmetic mean (which cancels first-order
  // conjugate/defective perturbation: mean of 4 + δ and 4 - δ is exact 4!) and verify
  // snapping to an exact integer when the matrix has integer entries.
  const refined = clusters.map((c) => {
    let lambda = c.sum / c.indices.length;
    if (allIntegerEntries) {
      const nearest = Math.round(lambda);
      if (Math.abs(lambda - nearest) < 1e-4) {
        const testM = rows.map((r, i) => r.map((v, j) => (i === j ? v - nearest : v)));
        if (jordanNullSpace(testM, n).length >= 1) {
          lambda = nearest;
        }
      }
    }
    return { lambda, indices: c.indices };
  });

  refined.sort((a, b) => a.lambda - b.lambda);

  const J: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const Pcols: number[][] = [];
  let pos = 0;

  for (const cluster of refined) {
    const { lambda, indices } = cluster;
    const algMult = indices.length;
    const N = rows.map((r, i) => r.map((v, j) => (i === j ? v - lambda : v)));

    if (algMult === 1) {
      J[pos][pos] = lambda;
      Pcols.push(vectors[indices[0]]);
      pos += 1;
      continue;
    }

    const ker1 = jordanNullSpace(N, n);
    if (ker1.length >= algMult) {
      for (let k = 0; k < algMult; k++) {
        J[pos + k][pos + k] = lambda;
        Pcols.push(ker1[k]);
      }
      pos += algMult;
      continue;
    }

    // Build ascending kernel chain ker(N^1), ker(N^2), ...
    const powers: number[][][] = [
      Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))),
    ];
    const kernels: number[][][] = [[]];
    const dims: number[] = [0];
    for (let k = 1; k <= algMult + 1; k++) {
      powers.push(mulMat(powers[k - 1], N));
      const basis = jordanNullSpace(powers[k], n);
      kernels.push(basis);
      dims.push(basis.length);
      if (basis.length >= algMult && k > 1 && dims[k] === dims[k - 1]) break;
    }

    let maxLen = 1;
    while (maxLen < dims.length - 1 && dims[maxLen] < algMult) maxLen++;

    let higherTops: Array<{ level: number; top: number[] }> = [];
    for (let k = maxLen; k >= 1; k--) {
      const span: number[][] = [...kernels[k - 1]];
      for (const h of higherTops) span.push(jordanApplyPower(N, h.top, h.level - k));
      const tops = jordanExtendIndependent(span, kernels[k]);
      for (const top of tops) {
        for (let j = k - 1; j >= 0; j--) {
          Pcols.push(jordanApplyPower(N, top, j));
        }
        for (let b = 0; b < k; b++) {
          J[pos + b][pos + b] = lambda;
          if (b < k - 1) J[pos + b][pos + b + 1] = 1;
        }
        pos += k;
        higherTops.push({ level: k, top });
      }
    }
  }

  const P: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (j < Pcols.length ? Pcols[j][i] : i === j ? 1 : 0))
  );
  return { P, J };
}

/** Mathematica PascalCase alias of {@link jordanDecomposition}. */
export const JordanDecomposition = jordanDecomposition;

/**
 * Reusable matrix decomposition object (MATLAB `decomposition`).
 *
 * Factorizes a matrix once and solves multiple linear systems `A x = b` (via {@link solve})
 * or right-division systems `x A = b` (via {@link solveRight}) efficiently without re-factoring.
 */
export class MatrixDecomposition {
  /** Selected factorization type. */
  readonly type: Exclude<DecompositionType, 'auto'>;
  /** Dimensions `[rows, cols]` of the original matrix. */
  readonly matrixSize: readonly [number, number];
  /** Reciprocal 1-norm condition number estimate (`0` for singular/rectangular). */
  readonly rcond: number;

  private readonly original: number[][];
  private readonly diag?: number[];
  private readonly triKind?: 'upper' | 'lower';
  private readonly cholFactorMat?: number[][];
  private readonly ldlFac?: BunchKaufmanResult;
  private readonly luFac?: LUResult;
  private readonly qrQ?: number[][];
  private readonly qrR?: number[][];

  /** Construct a reusable decomposition from matrix `A` with optional explicit `type`. */
  constructor(
    A: LinalgMatrixInput,
    type: DecompositionType = 'auto',
    options: DecompositionOptions = {}
  ) {
    const rows = decompositionInputToNestedArray(A);
    const m = rows.length;
    const n = m > 0 ? rows[0].length : 0;
    for (let i = 0; i < m; i++) {
      if (rows[i].length !== n) {
        throw new TypeError('decomposition: matrix must be rectangular');
      }
    }
    this.original = rows.map((r) => r.slice());
    this.matrixSize = [m, n];

    // Estimate rcond for square matrices
    if (m === n && n > 0) {
      try {
        const ce = condest(DenseMatrix.fromArray(rows));
        this.rcond = Number.isFinite(ce) && ce > 0 ? 1 / ce : 0;
      } catch {
        this.rcond = 0;
      }
    } else {
      this.rcond = 0;
    }

    const chosen = this.resolveType(rows, m, n, type, options);
    this.type = chosen;

    if (chosen === 'diagonal') {
      this.diag = Array.from({ length: n }, (_, i) => rows[i][i]);
    } else if (chosen === 'triangular') {
      this.triKind = options.triangular ?? (isUpperTriangular(rows) ? 'upper' : 'lower');
    } else if (chosen === 'chol') {
      this.cholFactorMat = cholesky(rows, { lower: true }).L.toArray();
    } else if (chosen === 'ldl') {
      this.ldlFac = bunchKaufman(rows, { upper: false });
    } else if (chosen === 'lu') {
      this.luFac = lu(rows);
    } else {
      const q = qr(rows, { mode: 'reduced' });
      this.qrQ = q.Q.toArray();
      this.qrR = q.R.toArray();
    }
  }

  private resolveType(
    rows: number[][],
    m: number,
    n: number,
    requested: DecompositionType,
    options: DecompositionOptions
  ): Exclude<DecompositionType, 'auto'> {
    if (requested !== 'auto') {
      if (requested !== 'qr' && m !== n) {
        throw notSquareError(`decomposition: type '${requested}' requires a square matrix`);
      }
      return requested;
    }
    if (m !== n) return 'qr';
    if (n === 0) return 'diagonal';
    const isUp = isUpperTriangular(rows);
    const isLo = isLowerTriangular(rows);
    if (isUp && isLo) return 'diagonal';
    if (isUp || isLo) {
      if (!options.triangular) options.triangular = isUp ? 'upper' : 'lower';
      return 'triangular';
    }
    if (isSymmetricExact(rows)) {
      try {
        cholesky(rows, { lower: true });
        return 'chol';
      } catch {
        return 'ldl';
      }
    }
    return 'lu';
  }

  /** Returns `true` when the matrix is numerically ill-conditioned (`rcond < eps`). */
  isIllConditioned(): boolean {
    return this.rcond < Number.EPSILON;
  }

  /**
   * Solve `A x = b` (left division `dA \ b`) for a vector `b` (`number[]`) or matrix `B` (`number[][]`).
   */
  solve(b: readonly number[] | Float64Array): number[];
  solve(b: readonly (readonly number[])[]): number[][];
  solve(
    b: readonly number[] | Float64Array | readonly (readonly number[])[]
  ): number[] | number[][];
  solve(
    b: readonly number[] | Float64Array | readonly (readonly number[])[]
  ): number[] | number[][] {
    const [m, n] = this.matrixSize;
    const isMatrix = Array.isArray(b) && b.length > 0 && Array.isArray(b[0]);
    const bMat: number[][] = isMatrix
      ? (b as readonly (readonly number[])[]).map((r) => r.slice())
      : Array.from(b as ArrayLike<number>, (v) => [v]);
    if (bMat.length !== m) {
      throw new RangeError(
        `decomposition.solve: RHS rows (${bMat.length}) must match A rows (${m})`
      );
    }
    const cols = bMat.length > 0 ? bMat[0].length : 0;

    if (this.type === 'qr') {
      return isMatrix
        ? lstsq(this.original, bMat)
        : lstsq(this.original, Array.from(b as ArrayLike<number>));
    }

    if (this.type === 'chol' && this.cholFactorMat !== undefined) {
      return isMatrix
        ? choSolve({ c: this.cholFactorMat, lower: true }, bMat)
        : choSolve({ c: this.cholFactorMat, lower: true }, Array.from(b as ArrayLike<number>));
    }

    const out: number[][] = Array.from({ length: n }, () => new Array<number>(cols).fill(0));
    for (let col = 0; col < cols; col++) {
      const rhsCol = bMat.map((r) => r[col]);
      let sol: number[];
      if (this.type === 'diagonal' && this.diag !== undefined) {
        sol = new Array<number>(n);
        for (let i = 0; i < n; i++) {
          if (this.diag[i] === 0) {
            throw new NumericError({
              reason: 'singular',
              fn: 'decomposition.solve',
              message: `decomposition.solve: zero diagonal entry at ${i}`,
            });
          }
          sol[i] = rhsCol[i] / this.diag[i];
        }
      } else if (this.type === 'triangular') {
        sol = solveTriangularVec(this.original, rhsCol, this.triKind === 'lower');
      } else if (this.type === 'ldl' && this.ldlFac !== undefined) {
        sol = solveLdlVec(this.ldlFac, rhsCol);
      } else if (this.luFac !== undefined) {
        sol = luSolve(this.luFac, rhsCol);
      } else {
        sol = lstsq(this.original, rhsCol);
      }
      for (let i = 0; i < n; i++) out[i][col] = sol[i];
    }

    return isMatrix ? out : out.map((r) => r[0]);
  }

  /**
   * Solve `x A = b` (right division `b / dA`), equivalently `Aᵀ xᵀ = bᵀ`.
   */
  solveRight(b: readonly number[] | Float64Array): number[];
  solveRight(b: readonly (readonly number[])[]): number[][];
  solveRight(
    b: readonly number[] | Float64Array | readonly (readonly number[])[]
  ): number[] | number[][];
  solveRight(
    b: readonly number[] | Float64Array | readonly (readonly number[])[]
  ): number[] | number[][] {
    const [m, n] = this.matrixSize;
    const At = Array.from({ length: n }, (_, j) =>
      Array.from({ length: m }, (_, i) => this.original[i][j])
    );
    const dAt = new MatrixDecomposition(At, 'auto');
    const isMatrix = Array.isArray(b) && b.length > 0 && Array.isArray(b[0]);
    if (!isMatrix) {
      return dAt.solve(Array.from(b as ArrayLike<number>));
    }
    const bMat = b as readonly (readonly number[])[];
    const rowsB = bMat.length;
    const colsB = rowsB > 0 ? bMat[0].length : 0;
    const Bt = Array.from({ length: colsB }, (_, j) =>
      Array.from({ length: rowsB }, (_, i) => bMat[i][j])
    );
    const Xt = dAt.solve(Bt);
    const outRows = Xt.length > 0 ? Xt[0].length : 0;
    const outCols = Xt.length;
    return Array.from({ length: outRows }, (_, i) =>
      Array.from({ length: outCols }, (_, j) => Xt[j][i])
    );
  }

  /** Access QR factors when `type === 'qr'` (or undefined otherwise). */
  get factors(): { Q?: number[][]; R?: number[][] } {
    return { Q: this.qrQ, R: this.qrR };
  }
}

function isUpperTriangular(A: number[][]): boolean {
  const n = A.length;
  for (let i = 1; i < n; i++) {
    for (let j = 0; j < i; j++) if (A[i][j] !== 0) return false;
  }
  return true;
}

function isLowerTriangular(A: number[][]): boolean {
  const n = A.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) if (A[i][j] !== 0) return false;
  }
  return true;
}

function isSymmetricExact(A: number[][]): boolean {
  const n = A.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(A[i][j] - A[j][i]) > 1e-12 * Math.max(1, Math.abs(A[i][j]), Math.abs(A[j][i]))) {
        return false;
      }
    }
  }
  return true;
}

function solveTriangularVec(A: number[][], b: number[], lower: boolean): number[] {
  const n = b.length;
  const x = new Array<number>(n).fill(0);
  if (lower) {
    for (let i = 0; i < n; i++) {
      let s = b[i];
      for (let j = 0; j < i; j++) s -= A[i][j] * x[j];
      if (A[i][i] === 0) {
        throw new NumericError({
          reason: 'singular',
          fn: 'decomposition.solve',
          message: `decomposition.solve: singular lower-triangular matrix at row ${i}`,
        });
      }
      x[i] = s / A[i][i];
    }
  } else {
    for (let i = n - 1; i >= 0; i--) {
      let s = b[i];
      for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
      if (A[i][i] === 0) {
        throw new NumericError({
          reason: 'singular',
          fn: 'decomposition.solve',
          message: `decomposition.solve: singular upper-triangular matrix at row ${i}`,
        });
      }
      x[i] = s / A[i][i];
    }
  }
  return x;
}

function solveLdlVec(fac: BunchKaufmanResult, b: number[]): number[] {
  const L = fac.L!;
  const D = fac.D;
  const perm = fac.perm;
  const n = perm.length;
  // Permute rhs: pb[i] = b[perm[i]]
  const y = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = b[perm[i]];
    for (let j = 0; j < i; j++) s -= L[i][j] * y[j];
    y[i] = s;
  }
  // Solve block-diagonal D z = y (1x1 and 2x2 blocks)
  const z = new Array<number>(n).fill(0);
  let i = 0;
  while (i < n) {
    if (i + 1 < n && D[i + 1][i] !== 0) {
      const a = D[i][i];
      const bVal = D[i][i + 1];
      const cVal = D[i + 1][i];
      const d = D[i + 1][i + 1];
      const det = a * d - bVal * cVal;
      if (det === 0) {
        throw new NumericError({
          reason: 'singular',
          fn: 'decomposition.solve',
          message: `decomposition.solve: singular 2x2 LDL block at ${i}`,
        });
      }
      z[i] = (d * y[i] - bVal * y[i + 1]) / det;
      z[i + 1] = (-cVal * y[i] + a * y[i + 1]) / det;
      i += 2;
    } else {
      if (D[i][i] === 0) {
        throw new NumericError({
          reason: 'singular',
          fn: 'decomposition.solve',
          message: `decomposition.solve: singular 1x1 LDL block at ${i}`,
        });
      }
      z[i] = y[i] / D[i][i];
      i += 1;
    }
  }
  // Back-substitute L^T w = z
  const w = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = z[r];
    for (let j = r + 1; j < n; j++) s -= L[j][r] * w[j];
    w[r] = s;
  }
  // Unpermute: x[perm[i]] = w[i]
  const x = new Array<number>(n).fill(0);
  for (let r = 0; r < n; r++) x[perm[r]] = w[r];
  return x;
}

/**
 * Create a reusable {@link MatrixDecomposition} object for fast repeated linear solves
 * (MATLAB `dA = decomposition(A, type)`).
 *
 * @param A - Input matrix (`m × n`).
 * @param type - Factorization type (`'auto'` default, `'diagonal'`, `'triangular'`, `'chol'`, `'ldl'`, `'lu'`, or `'qr'`).
 * @param options - Optional hints.
 * @returns Reusable {@link MatrixDecomposition}.
 */
export function decomposition(
  A: LinalgMatrixInput,
  type: DecompositionType = 'auto',
  options?: DecompositionOptions
): MatrixDecomposition {
  return new MatrixDecomposition(A, type, options);
}
