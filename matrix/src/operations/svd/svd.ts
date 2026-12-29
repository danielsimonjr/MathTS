/**
 * Singular Value Decomposition (SVD)
 *
 * Implements SVD using Golub-Reinsch bidiagonalization and implicit QR.
 * A = U * S * V^T where:
 *   - U: m x m orthogonal matrix (left singular vectors)
 *   - S: m x n diagonal matrix (singular values)
 *   - V: n x n orthogonal matrix (right singular vectors)
 */

import { eye, ldexp, ldexpMatrix, entryRange, withPow2Scale, SQUARED, FOURTH } from '../common.js';
import { SQUARES_SAFE_MIN } from '@danielsimonjr/mathts-core';
import { sqrtOfSumSquares } from '../../types/dense/reduction.js';
import {
  decompositionSource,
  type DecompositionMatrixInput,
  type DecompositionSource,
} from '../as-packed.js';
import { lu, luSolve } from '../triangular/lu.js';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';

/**
 * Result of SVD decomposition
 */
export interface SVDResult {
  /** Left singular vectors (m x m) */
  U: number[][];
  /** Singular values (min(m,n) values) */
  S: number[];
  /** Right singular vectors (n x n) */
  V: number[][];
  /** Rank estimate */
  rank: number;
}

/**
 * Norm order accepted by {@link cond}.
 */
export type CondNorm = 1 | 2 | -1 | -2 | number | 'fro' | 'inf' | '-inf';

/**
 * Options for SVD computation
 */
export interface SVDOptions {
  /** Maximum number of iterations */
  maxIterations?: number;
  /** Convergence tolerance */
  tolerance?: number;
  /**
   * Complete the thin factor to a square orthonormal basis (U → m×m for tall
   * inputs, V → n×n for wide ones), numpy `full_matrices=True` style, so the
   * rectangular-Σ reconstruction `A = U·Σ·Vᵀ` holds. Default `false` = thin
   * factors (the library's long-standing behavior; the option was previously
   * accepted but ignored — B-4).
   */
  fullMatrices?: boolean;
  /** Snake-case alias for {@link fullMatrices} (NumPy/SciPy `full_matrices`). */
  full_matrices?: boolean;
  /** When `false`, compute and return only the singular values array `S` (default `true`). */
  computeUv?: boolean;
  /** Snake-case alias for {@link computeUv} (NumPy/SciPy `compute_uv`). */
  compute_uv?: boolean;
  /** Threshold for rank determination */
  rankTolerance?: number;
}

/**
 * Return type of {@link svd} conditioned on `computeUv` / `compute_uv`.
 */
export type SVDReturn<TOpts> = TOpts extends { computeUv: false } | { compute_uv: false }
  ? number[]
  : TOpts extends
        (SVDOptions & { computeUv?: true; compute_uv?: true }) | 'econ' | 'full' | undefined
    ? SVDResult
    : SVDResult | number[];

const DEFAULT_MAX_ITERATIONS = 1000;
const DEFAULT_TOLERANCE = 1e-12;

/**
 * Compute Householder reflector `(v, beta)` in-place in `v[off .. off + len - 1]`.
 *
 * Preserves the exact degenerate branch (`sigma === 0 && x0 < 0` → `beta = 2`,
 * so `H = I - 2 e_0 e_0^T` is orthogonal and flips the sign of `x0`, #1082).
 */
function householderInPlace(v: Float64Array, off: number, len: number): number {
  let sigma = 0;
  for (let i = 1; i < len; i++) {
    const xi = v[off + i];
    sigma += xi * xi;
  }
  const x0 = v[off];
  v[off] = 1;

  if (sigma === 0) {
    return x0 < 0 ? 2 : 0;
  }

  const mu = Math.sqrt(x0 * x0 + sigma);
  const v0 = x0 <= 0 ? x0 - mu : -sigma / (x0 + mu);
  const v0Sq = v0 * v0;
  const beta = (2 * v0Sq) / (sigma + v0Sq);
  for (let i = 1; i < len; i++) {
    v[off + i] /= v0;
  }
  return beta;
}

/**
 * Apply a Givens rotation `(c, s)` to columns `colA` and `colB` of a column-major
 * `rows × cols` flat `Float64Array` `A`:
 *   A[:, colA] = c * A[:, colA] - s * A[:, colB]
 *   A[:, colB] = s * A[:, colA] + c * A[:, colB]
 */
function applyGivensColsFlat(
  A: Float64Array,
  rows: number,
  c: number,
  s: number,
  colA: number,
  colB: number
): void {
  const offA = colA * rows;
  const offB = colB * rows;
  for (let j = 0; j < rows; j++) {
    const a = A[offA + j];
    const b = A[offB + j];
    A[offA + j] = c * a - s * b;
    A[offB + j] = s * a + c * b;
  }
}

/**
 * Flat `Float64Array` Golub-Reinsch bidiagonalization of `B` (`m × n`, `m >= n`,
 * row-major, overwritten in place).
 *
 * - Uses row-major AXPY updates for left Householders (unit-stride reads/writes).
 * - When `computeUv === true`, accumulates thin `U` (`m × n`) and `V` (`n × n`)
 *   in column-major `Float64Array` storage via backward Householder accumulation
 *   (`O(m n²)` for `U` instead of `O(m² n)`, and `(2/3) n³` for `V` instead of `2 n³`).
 * - When `computeUv === false`, skips all `U` and `V` storage and work.
 */
function bidiagonalizeFlat(
  B: Float64Array,
  m: number,
  n: number,
  computeUv: boolean
): {
  d: Float64Array;
  e: Float64Array;
  U: Float64Array | null;
  V: Float64Array | null;
} {
  const leftCount = Math.min(n, m - 1);
  const rightCount = Math.max(0, n - 2);

  const leftV = computeUv
    ? new Float64Array(leftCount * m - ((leftCount * (leftCount - 1)) >> 1))
    : new Float64Array(m);
  const leftOffs = computeUv ? new Int32Array(leftCount) : null;
  const leftBetas = computeUv ? new Float64Array(leftCount) : null;

  const rightV = computeUv
    ? new Float64Array(rightCount * (n - 1) - ((rightCount * (rightCount - 1)) >> 1))
    : new Float64Array(n);
  const rightOffs = computeUv ? new Int32Array(rightCount) : null;
  const rightBetas = computeUv ? new Float64Array(rightCount) : null;

  const w = new Float64Array(n);
  let leftCursor = 0;
  let rightCursor = 0;

  for (let k = 0; k < n; k++) {
    // Left Householder to zero column k below diagonal
    if (k < m - 1) {
      const len = m - k;
      const vOff = computeUv ? leftCursor : 0;
      for (let i = 0; i < len; i++) {
        leftV[vOff + i] = B[(k + i) * n + k];
      }
      const beta = householderInPlace(leftV, vOff, len);
      if (computeUv) {
        leftOffs![k] = vOff;
        leftBetas![k] = beta;
        leftCursor += len;
      }

      if (beta !== 0) {
        for (let j = k; j < n; j++) w[j] = 0;
        for (let i = 0; i < len; i++) {
          const vi = leftV[vOff + i];
          const row = (k + i) * n;
          for (let j = k; j < n; j++) {
            w[j] += vi * B[row + j];
          }
        }
        for (let i = 0; i < len; i++) {
          const f = beta * leftV[vOff + i];
          const row = (k + i) * n;
          for (let j = k; j < n; j++) {
            B[row + j] -= f * w[j];
          }
        }
      }
    }

    // Right Householder to zero row k past superdiagonal
    if (k < n - 2) {
      const colStart = k + 1;
      const len = n - colStart;
      const rvOff = computeUv ? rightCursor : 0;
      const kRowOff = k * n + colStart;
      for (let j = 0; j < len; j++) {
        rightV[rvOff + j] = B[kRowOff + j];
      }
      const beta = householderInPlace(rightV, rvOff, len);
      if (computeUv) {
        rightOffs![k] = rvOff;
        rightBetas![k] = beta;
        rightCursor += len;
      }

      if (beta !== 0) {
        for (let i = k; i < m; i++) {
          const rowOff = i * n + colStart;
          let dot = 0;
          for (let j = 0; j < len; j++) {
            dot += B[rowOff + j] * rightV[rvOff + j];
          }
          dot *= beta;
          for (let j = 0; j < len; j++) {
            B[rowOff + j] -= dot * rightV[rvOff + j];
          }
        }
      }
    }
  }

  const d = new Float64Array(n);
  const e = new Float64Array(Math.max(0, n - 1));
  for (let i = 0; i < n; i++) {
    d[i] = B[i * n + i];
    if (i < n - 1) {
      e[i] = B[i * n + i + 1];
    }
  }

  if (!computeUv) {
    return { d, e, U: null, V: null };
  }

  // Backward-accumulate thin U (m × n, column-major: U[col * m + row]).
  const U = new Float64Array(m * n);
  for (let j = 0; j < n; j++) U[j * m + j] = 1;
  for (let k = leftCount - 1; k >= 0; k--) {
    const beta = leftBetas![k];
    if (beta === 0) continue;
    const vOff = leftOffs![k];
    const len = m - k;
    for (let j = k; j < n; j++) {
      const colOff = j * m + k;
      let dot = 0;
      for (let i = 0; i < len; i++) {
        dot += leftV[vOff + i] * U[colOff + i];
      }
      dot *= beta;
      for (let i = 0; i < len; i++) {
        U[colOff + i] -= dot * leftV[vOff + i];
      }
    }
  }

  // Backward-accumulate V (n × n, column-major: V[col * n + row]).
  const V = new Float64Array(n * n);
  for (let j = 0; j < n; j++) V[j * n + j] = 1;
  for (let k = rightCount - 1; k >= 0; k--) {
    const beta = rightBetas![k];
    if (beta === 0) continue;
    const vOff = rightOffs![k];
    const start = k + 1;
    const len = n - start;
    for (let j = start; j < n; j++) {
      const colOff = j * n + start;
      let dot = 0;
      for (let i = 0; i < len; i++) {
        dot += rightV[vOff + i] * V[colOff + i];
      }
      dot *= beta;
      for (let i = 0; i < len; i++) {
        V[colOff + i] -= dot * rightV[vOff + i];
      }
    }
  }

  return { d, e, U, V };
}

/**
 * Golub-Kahan SVD step (implicit zero-shift QR) on flat arrays.
 * When `U` and `V` are null (`computeUv === false`), skips all column rotations.
 */
function svdStepFlat(
  d: Float64Array,
  e: Float64Array,
  U: Float64Array | null,
  V: Float64Array | null,
  m: number,
  n: number,
  start: number,
  end: number
): void {
  if (end - start + 1 < 2) return;

  // Wilkinson shift from trailing 2x2 of B'*B
  const dm1 = d[end - 1];
  const em1 = e[end - 1];
  const dn = d[end];

  const a = dm1 * dm1 + (end > start + 1 ? e[end - 2] * e[end - 2] : 0);
  const b = dm1 * em1;
  const c = dn * dn + em1 * em1;

  const trace = a + c;
  const det = a * c - b * b;
  const disc = Math.sqrt(Math.max(0, (trace * trace) / 4 - det));

  const e1 = trace / 2 + disc;
  const e2 = trace / 2 - disc;
  const shift = Math.abs(e1 - c) < Math.abs(e2 - c) ? e1 : e2;

  // Initial rotation
  let f = d[start] * d[start] - shift;
  let g = d[start] * e[start];

  for (let k = start; k < end; k++) {
    // Inline Givens rotation to zero g without allocating { c, s }
    let cs: number;
    let sn: number;
    if (g === 0) {
      cs = 1;
      sn = 0;
    } else if (Math.abs(g) > Math.abs(f)) {
      const t = -f / g;
      sn = 1 / Math.sqrt(1 + t * t);
      cs = sn * t;
    } else {
      const t = -g / f;
      cs = 1 / Math.sqrt(1 + t * t);
      sn = cs * t;
    }

    if (k > start) {
      e[k - 1] = cs * f - sn * g;
    }

    f = cs * d[k] - sn * e[k];
    e[k] = sn * d[k] + cs * e[k];
    g = -sn * d[k + 1];
    d[k + 1] = cs * d[k + 1];

    if (V !== null) {
      applyGivensColsFlat(V, n, cs, sn, k, k + 1);
    }

    // Left rotation to zero g
    let cs2: number;
    let sn2: number;
    if (g === 0) {
      cs2 = 1;
      sn2 = 0;
    } else if (Math.abs(g) > Math.abs(f)) {
      const t = -f / g;
      sn2 = 1 / Math.sqrt(1 + t * t);
      cs2 = sn2 * t;
    } else {
      const t = -g / f;
      cs2 = 1 / Math.sqrt(1 + t * t);
      sn2 = cs2 * t;
    }

    d[k] = cs2 * f - sn2 * g;
    f = cs2 * e[k] - sn2 * d[k + 1];
    d[k + 1] = sn2 * e[k] + cs2 * d[k + 1];

    if (k < end - 1) {
      g = -sn2 * e[k + 1];
      e[k + 1] = cs2 * e[k + 1];
    }

    if (U !== null) {
      applyGivensColsFlat(U, m, cs2, sn2, k, k + 1);
    }
  }

  e[end - 1] = f;
}

/**
 * Handle zero on diagonal: chase superdiagonal to zero with Givens rotations.
 */
function handleZeroFlat(
  d: Float64Array,
  e: Float64Array,
  V: Float64Array | null,
  n: number,
  zeroIdx: number
): void {
  for (let k = zeroIdx; k < n - 1; k++) {
    const ga = d[k + 1];
    const gb = e[k];
    let c: number;
    let s: number;
    if (gb === 0) {
      c = 1;
      s = 0;
    } else if (Math.abs(gb) > Math.abs(ga)) {
      const t = -ga / gb;
      s = 1 / Math.sqrt(1 + t * t);
      c = s * t;
    } else {
      const t = -gb / ga;
      c = 1 / Math.sqrt(1 + t * t);
      s = c * t;
    }

    d[k + 1] = c * d[k + 1] - s * e[k];
    e[k] = 0;

    if (k < n - 2) {
      const temp = e[k + 1];
      e[k + 1] = c * temp;
      e[k] = -s * temp;
    }

    if (V !== null) {
      applyGivensColsFlat(V, n, c, s, k + 1, k);
    }
  }
}

/**
 * One-sided Jacobi SVD of a tall/square matrix (m >= n). Numerically robust and
 * correct for **rank-deficient** inputs — used as a fallback when the bidiagonal
 * Golub-Reinsch path above hits an exact zero singular value (its `handleZero`
 * bulge-chasing is unreliable there). Rotates the columns of a working copy `W`
 * to mutual orthogonality; the column norms are the singular values and the
 * normalized columns are the left singular vectors. `V` accumulates the
 * rotations. Returns the pre-sort `{ d, U, V }` so the shared tail (positive-σ /
 * sort / transpose) applies unchanged.
 */
export function jacobiSVD(A: number[][]): { d: number[]; U: number[][]; V: number[][] } {
  const m = A.length;
  const n = A[0].length;
  const W = A.map((row) => row.slice()); // m×n; columns converge to σ·u
  const V = eye(n);
  const EPS = 1e-15;
  const MAX_SWEEPS = 60;

  for (let sweep = 0; sweep < MAX_SWEEPS; sweep++) {
    let rotated = false;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        let alpha = 0;
        let beta = 0;
        let gamma = 0;
        for (let i = 0; i < m; i++) {
          alpha += W[i][p] * W[i][p];
          gamma += W[i][q] * W[i][q];
          beta += W[i][p] * W[i][q];
        }
        const pn = sqrtOfSumSquares(alpha, () => W.map((row) => row[p]));
        const qn = sqrtOfSumSquares(gamma, () => W.map((row) => row[q]));
        if (pn === 0 || qn === 0) continue;
        if (
          (!Number.isFinite(pn) || !Number.isFinite(qn)) &&
          Math.abs(beta) <= EPS * Math.sqrt(alpha * gamma)
        )
          continue;
        const product = pn * qn;
        let correlation = beta / product;
        if (product < SQUARES_SAFE_MIN || !Number.isFinite(product) || !Number.isFinite(beta)) {
          // Compute the inner product of the unit columns when the physical
          // units of the product would lose range before the convergence test.
          correlation = 0;
          for (let i = 0; i < m; i++) correlation += (W[i][p] / pn) * (W[i][q] / qn);
        }
        if (Math.abs(correlation) <= EPS) continue;

        // Solve for the rotation using a dimensionless Gram matrix. The
        // rationalized tangent avoids forming zeta or zeta squared.
        const scale = Math.max(pn, qn);
        const a = pn / scale;
        const b = qn / scale;
        const diagonal = (b - a) * (b + a);
        const coupling = 2 * correlation * a * b;
        const t =
          diagonal === 0
            ? 1
            : coupling / (diagonal + Math.sign(diagonal) * Math.hypot(diagonal, coupling));
        if (t === 0) {
          // The right rotation can round to zero when the ratio of column
          // lengths has no binary64 representation. Its effect on the small
          // column is still representable: remove the projection in unit
          // coordinates, then restore that column's scale.
          const [small, large, smallNorm, largeNorm] = pn < qn ? [p, q, pn, qn] : [q, p, qn, pn];
          for (let i = 0; i < m; i++) {
            W[i][small] =
              (W[i][small] / smallNorm - correlation * (W[i][large] / largeNorm)) * smallNorm;
          }
          rotated = true;
          continue;
        }
        rotated = true;
        const c = 1 / Math.sqrt(1 + t * t);
        const s = c * t;
        for (let i = 0; i < m; i++) {
          const wip = W[i][p];
          const wiq = W[i][q];
          W[i][p] = c * wip - s * wiq;
          W[i][q] = s * wip + c * wiq;
        }
        for (let i = 0; i < n; i++) {
          const vip = V[i][p];
          const viq = V[i][q];
          V[i][p] = c * vip - s * viq;
          V[i][q] = s * vip + c * viq;
        }
      }
    }
    if (!rotated) break;
  }

  const d = new Array(n).fill(0);
  const U = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let j = 0; j < n; j++) {
    let norm = 0;
    for (let i = 0; i < m; i++) norm += W[i][j] * W[i][j];
    norm = sqrtOfSumSquares(norm, () => W.map((row) => row[j]));
    d[j] = norm;
    if (norm > 0) {
      for (let i = 0; i < m; i++) U[i][j] = W[i][j] / norm;
    }
    // else σ = 0 — the U column is filled with a null-space basis vector below so
    // the returned U stays orthonormal (a bare zero column would break that).
  }

  // Complete any σ = 0 columns to an orthonormal basis (Gram-Schmidt against the
  // already-filled columns, seeded from standard basis vectors). Processed in
  // ascending j so each new column is orthogonal to all previously filled ones.
  for (let j = 0; j < n; j++) {
    if (d[j] > 0) continue;
    const col = new Array(m).fill(0);
    for (let seed = 0; seed < m; seed++) {
      col.fill(0);
      col[seed] = 1;
      for (let c = 0; c < n; c++) {
        if (c === j) continue;
        let dot = 0;
        for (let i = 0; i < m; i++) dot += col[i] * U[i][c];
        for (let i = 0; i < m; i++) col[i] -= dot * U[i][c];
      }
      let nrm = 0;
      for (let i = 0; i < m; i++) nrm += col[i] * col[i];
      nrm = Math.sqrt(nrm);
      if (nrm > 1e-8) {
        for (let i = 0; i < m; i++) U[i][j] = col[i] / nrm;
        break;
      }
    }
  }
  return { d, U, V };
}

/**
 * Compute SVD of a matrix
 *
 * @param matrix - Input matrix (m x n)
 * @param options - Computation options
 * @returns SVD decomposition
 */

/**
 * Extend `m×k` orthonormal columns to a full `m×m` orthonormal basis (B-4).
 * Candidates are the standard basis vectors, orthogonalized by modified
 * Gram-Schmidt with one re-orthogonalization pass; a candidate is accepted when
 * its residual norm is non-negligible (> 0.1 — for orthonormal starting columns
 * at least m−k of the eᵢ always qualify, since the projector's diagonal cannot
 * be all-ones on more than k coordinates).
 */
function completeOrthonormalBasis(cols: number[][], m: number): number[][] {
  const k = cols[0]?.length ?? 0;
  const basis: number[][] = Array.from({ length: k }, (_, j) => cols.map((row) => row[j]));
  for (let cand = 0; cand < m && basis.length < m; cand++) {
    const v = Array.from({ length: m }, (_, i) => (i === cand ? 1 : 0));
    for (let pass = 0; pass < 2; pass++) {
      for (const b of basis) {
        let dot = 0;
        for (let i = 0; i < m; i++) dot += v[i] * b[i];
        for (let i = 0; i < m; i++) v[i] -= dot * b[i];
      }
    }
    let norm = 0;
    for (let i = 0; i < m; i++) norm += v[i] * v[i];
    norm = Math.sqrt(norm);
    if (norm > 0.1) {
      basis.push(v.map((x) => x / norm));
    }
  }
  return Array.from({ length: m }, (_, i) => basis.map((b) => b[i]));
}

/**
 * Compute the singular value decomposition A = U · diag(S) · Vᵀ.
 *
 * The singular values in `S` are non-negative and in descending order.
 * If a singular value is near zero, the function computes the decomposition
 * again with one-sided Jacobi SVD, because that method is correct for
 * rank-deficient input.
 *
 * @param matrix - `DenseMatrix`, nested `number[][]`, square row-major
 *   `Float64Array`, or `{ data, rows, cols }`.
 * @param options - Iteration limit, tolerances, and the `fullMatrices` flag.
 *   Default rank tolerance: 1e-10.
 * @returns The factors U, S, and V, and the numerical rank. For an empty
 *   input, all arrays are empty and the rank is 0.
 * @throws Error if a `Float64Array` length is not a perfect square.
 */
export function svd<const TOpts extends SVDOptions | 'econ' | 'full' | undefined = undefined>(
  matrix: DecompositionMatrixInput,
  options?: TOpts
): SVDReturn<TOpts>;
export function svd(
  matrix: DecompositionMatrixInput,
  options: SVDOptions | 'econ' | 'full' = {}
): SVDResult | number[] {
  let resolved: SVDOptions;
  if (typeof options === 'string') {
    if (options === 'econ') resolved = { fullMatrices: false };
    else if (options === 'full') resolved = { fullMatrices: true };
    else {
      throw new TypeError(`svd: unknown string option "${options}" (expected 'econ' or 'full')`);
    }
  } else {
    resolved = options;
  }
  const computeUv = resolved.computeUv ?? resolved.compute_uv ?? true;
  if (!computeUv) {
    return singularValues(matrix, resolved);
  }
  return svdOfSource(decompositionSource(matrix), resolved);
}

/**
 * The SVD kernel. It takes a resolved source, so a caller that already holds one
 * (`pinv`, `lowRankApprox`, `svdWasm`) does not convert the input again.
 */
export function svdOfSource(source: DecompositionSource, options: SVDOptions = {}): SVDResult {
  return svdScaled(
    source,
    (rows) => {
      const r = svdKernel(rows, options, true);
      return { value: r, S: r.S };
    },
    (r, e) => ({ ...r, S: r.S.map((v) => ldexp(v, -e)) })
  );
}

/** A result of `call` and the singular values it was computed from. */
interface WithS<T> {
  value: T;
  S: readonly number[];
}

/**
 * Run `call` on the SVD kernel with the input scaled into [2^-SQUARED, 2^FOURTH] (#1104).
 * Copies the input rows once and reuses them directly when `e === 0` (avoiding a second
 * `source.copyRows` inside the kernel).
 */
function svdScaled<T>(
  source: DecompositionSource,
  call: (rows: number[][]) => WithS<T>,
  unscale: (r: T, e: number) => T
): T {
  const rows = source.copyRows(false);
  return withPow2Scale<WithS<T>>(
    entryRange(rows),
    -SQUARED,
    FOURTH,
    (e) => {
      if (e === 0) return call(rows);
      const scaledRows = rows.map((row) => row.slice());
      ldexpMatrix(scaledRows, e);
      const r = call(scaledRows);
      return { value: unscale(r.value, e), S: r.S.map((v) => ldexp(v, -e)) };
    },
    false,
    // An entry span beyond the double range keeps the unscaled run only when its
    // singular values agree with those of the scaled run (#1129). A finite unscaled
    // result can come from NaN or wrong singular values.
    (u, s) => singularValuesAgree(u.S, s.S)
  ).value;
}

/** True when every |Su[i] - Ss[i]| is at most 1e-10 · Ss[0]. */
function singularValuesAgree(Su: readonly number[], Ss: readonly number[]): boolean {
  if (Su.length !== Ss.length || !Su.every(Number.isFinite)) return false;
  const tol = 1e-10 * Ss[0];
  return Su.every((v, i) => Math.abs(v - Ss[i]) <= tol);
}

/** Transpose a nested `m × n` matrix into an `n × m` nested copy. */
function transposeNested(rows: number[][]): number[][] {
  const r = rows.length;
  const c = r === 0 ? 0 : rows[0].length;
  const out = new Array<number[]>(c);
  for (let j = 0; j < c; j++) {
    const col = new Array<number>(r);
    for (let i = 0; i < r; i++) col[i] = rows[i][j];
    out[j] = col;
  }
  return out;
}

/** The SVD kernel, without scaling. `rows` is not modified. */
function svdKernel(rows: number[][], options: SVDOptions, computeUv: boolean): SVDResult {
  const {
    maxIterations = DEFAULT_MAX_ITERATIONS,
    tolerance = DEFAULT_TOLERANCE,
    rankTolerance = 1e-10,
  } = options;
  const fullMatrices = options.fullMatrices ?? options.full_matrices ?? false;

  const origM = rows.length;
  const origN = origM === 0 ? 0 : rows[0].length;

  if (origM === 0 || origN === 0) {
    return { U: [], S: [], V: [], rank: 0 };
  }

  // Transpose if origM < origN so the working matrix always has m >= n.
  const transposed = origM < origN;
  const m = transposed ? origN : origM;
  const n = transposed ? origM : origN;

  // Pack rows into flat row-major Float64Array (transposing on the fly if needed).
  const B = new Float64Array(m * n);
  if (!transposed) {
    for (let i = 0; i < m; i++) {
      const row = rows[i];
      const off = i * n;
      for (let j = 0; j < n; j++) B[off + j] = row[j];
    }
  } else {
    for (let i = 0; i < origM; i++) {
      const row = rows[i];
      for (let j = 0; j < origN; j++) B[j * n + i] = row[j];
    }
  }

  // Bidiagonalize on flat Float64Arrays (thin U and V accumulated only when computeUv).
  const { d, e, U, V } = bidiagonalizeFlat(B, m, n, computeUv);

  // Implicit QR iteration on bidiagonal
  let iter = 0;
  let end = n - 1;

  while (end > 0 && iter < maxIterations) {
    iter++; // Always increment to prevent infinite loops

    // Check for negligible superdiagonal
    let foundSplit = false;
    for (let i = end; i > 0; i--) {
      if (Math.abs(e[i - 1]) <= tolerance * (Math.abs(d[i - 1]) + Math.abs(d[i]))) {
        e[i - 1] = 0;
        if (i === end) {
          end--;
          foundSplit = true;
          break;
        }
      }
    }

    if (foundSplit) continue;

    // Check for zero on diagonal
    let zeroFound = false;
    for (let i = 0; i <= end; i++) {
      if (Math.abs(d[i]) <= tolerance) {
        d[i] = 0;
        handleZeroFlat(d, e, V, n, i);
        zeroFound = true;
        break;
      }
    }

    if (zeroFound) continue;

    // Find start of active block
    let start = end - 1;
    while (
      start > 0 &&
      Math.abs(e[start - 1]) > tolerance * (Math.abs(d[start - 1]) + Math.abs(d[start]))
    ) {
      start--;
    }

    // SVD step
    svdStepFlat(d, e, U, V, m, n, start, end);
  }

  // Rank-deficiency fallback: when an exact/near-zero singular value is detected,
  // recompute with one-sided Jacobi SVD (robust for rank-deficient inputs).
  let maxAbsD = 0;
  for (let i = 0; i < n; i++) {
    const ad = Math.abs(d[i]);
    if (ad > maxAbsD) maxAbsD = ad;
  }
  let hasNearZero = false;
  if (maxAbsD > 0) {
    const cutoff = rankTolerance * maxAbsD;
    for (let i = 0; i < n; i++) {
      if (Math.abs(d[i]) <= cutoff) {
        hasNearZero = true;
        break;
      }
    }
  }

  if (hasNearZero) {
    const jac = jacobiSVD(transposed ? transposeNested(rows) : rows);
    const dFinal = jac.d;
    const uFinal = jac.U;
    const vFinal = jac.V;

    for (let i = 0; i < dFinal.length; i++) {
      if (dFinal[i] < 0) {
        dFinal[i] = -dFinal[i];
        if (computeUv) {
          for (let j = 0; j < vFinal.length; j++) {
            vFinal[j][i] = -vFinal[j][i];
          }
        }
      }
    }

    const indices = Array.from({ length: dFinal.length }, (_, i) => i);
    indices.sort((a, b) => dFinal[b] - dFinal[a]);

    const sortedS = indices.map((i) => dFinal[i]);
    const maxS = sortedS[0] || 0;
    let rank = 0;
    for (const s of sortedS) {
      if (s > rankTolerance * maxS) rank++;
    }
    if (!computeUv) {
      return { U: [], S: sortedS, V: [], rank };
    }
    const sortedU = uFinal.map((row) => indices.map((i) => row[i]));
    const sortedV = vFinal.map((row) => indices.map((i) => row[i]));
    if (transposed) {
      return {
        U: sortedV,
        S: sortedS,
        V:
          fullMatrices && sortedU.length > (sortedU[0]?.length ?? 0)
            ? completeOrthonormalBasis(sortedU, sortedU.length)
            : sortedU,
        rank,
      };
    }
    return {
      U:
        fullMatrices && sortedU.length > (sortedU[0]?.length ?? 0)
          ? completeOrthonormalBasis(sortedU, sortedU.length)
          : sortedU,
      S: sortedS,
      V: sortedV,
      rank,
    };
  }

  // Ensure positive singular values (flip sign of corresponding V column when computeUv).
  for (let i = 0; i < n; i++) {
    if (d[i] < 0) {
      d[i] = -d[i];
      if (V !== null) {
        const off = i * n;
        for (let j = 0; j < n; j++) V[off + j] = -V[off + j];
      }
    }
  }

  // Sort singular values in descending order
  const indices = new Array<number>(n);
  for (let i = 0; i < n; i++) indices[i] = i;
  indices.sort((a, b) => d[b] - d[a]);

  const sortedS = new Array<number>(n);
  for (let i = 0; i < n; i++) sortedS[i] = d[indices[i]];

  const maxS = sortedS[0] || 0;
  let rank = 0;
  for (let i = 0; i < n; i++) {
    if (sortedS[i] > rankTolerance * maxS) rank++;
  }

  if (!computeUv) {
    return { U: [], S: sortedS, V: [], rank };
  }

  // Materialize sorted thin U (m × n) and V (n × n) from column-major Float64Arrays.
  const uFlat = U!;
  const vFlat = V!;
  const uColOffs = new Int32Array(n);
  const vColOffs = new Int32Array(n);
  for (let j = 0; j < n; j++) {
    uColOffs[j] = indices[j] * m;
    vColOffs[j] = indices[j] * n;
  }

  const sortedU = new Array<number[]>(m);
  for (let r = 0; r < m; r++) {
    const row = new Array<number>(n);
    for (let j = 0; j < n; j++) row[j] = uFlat[uColOffs[j] + r];
    sortedU[r] = row;
  }

  const sortedV = new Array<number[]>(n);
  for (let r = 0; r < n; r++) {
    const row = new Array<number>(n);
    for (let j = 0; j < n; j++) row[j] = vFlat[vColOffs[j] + r];
    sortedV[r] = row;
  }

  // Handle transposition. Internally m >= n, so sortedU is m×n thin and sortedV is n×n square;
  // fullMatrices completes the thin factor to a square orthonormal basis.
  if (transposed) {
    return {
      U: sortedV,
      S: sortedS,
      V:
        fullMatrices && sortedU.length > (sortedU[0]?.length ?? 0)
          ? completeOrthonormalBasis(sortedU, sortedU.length)
          : sortedU,
      rank,
    };
  }

  return {
    U:
      fullMatrices && sortedU.length > (sortedU[0]?.length ?? 0)
        ? completeOrthonormalBasis(sortedU, sortedU.length)
        : sortedU,
    S: sortedS,
    V: sortedV,
    rank,
  };
}

/**
 * Compute only singular values (faster than full SVD: skips U and V accumulation).
 */
export function singularValues(
  matrix: DecompositionMatrixInput,
  options?: Omit<SVDOptions, 'fullMatrices'>
): number[] {
  return svdScaled(
    decompositionSource(matrix),
    (rows) => {
      const S = svdKernel(rows, { ...options }, false).S;
      return { value: S, S };
    },
    (S, e) => S.map((v) => ldexp(v, -e))
  );
}

/**
 * Compute the pseudoinverse (Moore-Penrose inverse) using SVD
 */
export function pinv(matrix: DecompositionMatrixInput, options?: SVDOptions): number[][] {
  // pinv(2^e · A) = 2^-e · pinv(A).
  return svdScaled(
    decompositionSource(matrix),
    (rows) => {
      const r = svdKernel(rows, options ?? {}, true);
      const m = rows.length;
      const n = m === 0 ? 0 : rows[0].length;
      return { value: pinvOfSvd(r, m, n, options), S: r.S };
    },
    (P, e) => {
      ldexpMatrix(P, e);
      return P;
    }
  );
}

/** V · S⁺ · Uᵀ from an SVD of an m×n matrix. */
function pinvOfSvd(
  { U, S, V, rank }: SVDResult,
  m: number,
  n: number,
  options?: SVDOptions
): number[][] {
  if (rank === 0) {
    return Array.from({ length: n }, () => new Array(m).fill(0));
  }

  const tolerance = options?.rankTolerance ?? 1e-10;
  const maxS = S[0];

  // Compute V * S^{-1} * U^T
  const um = U.length;
  const vn = V.length;
  const k = S.length;

  // S^{-1} for non-negligible singular values
  const Sinv = S.map((s) => (s > tolerance * maxS ? 1 / s : 0));

  // Result is n x m
  const result = Array.from({ length: vn }, () => new Array(um).fill(0));

  for (let i = 0; i < vn; i++) {
    for (let j = 0; j < um; j++) {
      let sum = 0;
      for (let l = 0; l < k; l++) {
        sum += V[i][l] * Sinv[l] * U[j][l];
      }
      result[i][j] = sum;
    }
  }

  return result;
}

/**
 * Low-rank approximation using SVD
 * Keeps only the top r singular values
 */
export function lowRankApprox(
  matrix: DecompositionMatrixInput,
  r: number,
  options?: SVDOptions
): number[][] {
  return svdScaled(
    decompositionSource(matrix),
    (rows) => {
      const res = svdKernel(rows, options ?? {}, true);
      const m = rows.length;
      const n = m === 0 ? 0 : rows[0].length;
      return { value: lowRankOfSvd(res, m, n, r), S: res.S };
    },
    (M, e) => {
      ldexpMatrix(M, -e);
      return M;
    }
  );
}

/** U_r · S_r · V_rᵀ from an SVD of an m×n matrix. */
function lowRankOfSvd({ U, S, V }: SVDResult, m: number, n: number, r: number): number[][] {
  const k = Math.min(r, S.length);

  // Reconstruct with top k singular values
  const result = Array.from({ length: m }, () => new Array(n).fill(0));

  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      let sum = 0;
      for (let l = 0; l < k; l++) {
        sum += U[i][l] * S[l] * V[j][l];
      }
      result[i][j] = sum;
    }
  }

  return result;
}

/** Helper: compute matrix norm for cond(A, p) where p ∈ {1, -1, Infinity, -Infinity, 'fro'}. */
function condMatrixNorm(
  rows: readonly (readonly number[])[],
  p: 1 | -1 | 'inf' | '-inf' | 'fro'
): number {
  const m = rows.length;
  const n = m > 0 ? rows[0].length : 0;
  if (m === 0 || n === 0) return 0;
  if (p === 'fro') {
    let ss = 0;
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) ss += rows[i][j] * rows[i][j];
    }
    return sqrtOfSumSquares(ss, () => rows.flat());
  }
  if (p === 1 || p === -1) {
    let best = p === 1 ? 0 : Infinity;
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let i = 0; i < m; i++) s += Math.abs(rows[i][j]);
      if (p === 1 ? s > best : s < best) best = s;
    }
    return best;
  }
  // 'inf' or '-inf'
  let best = p === 'inf' ? 0 : Infinity;
  for (let i = 0; i < m; i++) {
    let s = 0;
    for (let j = 0; j < n; j++) s += Math.abs(rows[i][j]);
    if (p === 'inf' ? s > best : s < best) best = s;
  }
  return best;
}

/**
 * Compute condition number of a matrix in the requested norm `p` (default: 2-norm via SVD).
 *
 * Supported norms `p` (matching `numpy.linalg.cond` / MATLAB `cond`):
 * - `undefined` or `2`: spectral condition number `σ_max / σ_min`
 * - `-2`: reciprocal spectral condition number `σ_min / σ_max`
 * - `1`: `‖A‖₁ · ‖A⁻¹‖₁` (requires square matrix)
 * - `-1`: `‖A‖₋₁ · ‖A⁻¹‖₋₁` (requires square matrix)
 * - `Infinity` or `'inf'`: `‖A‖_∞ · ‖A⁻¹‖_∞` (requires square matrix)
 * - `-Infinity` or `'-inf'`: `‖A‖₋∞ · ‖A⁻¹‖₋∞` (requires square matrix)
 * - `'fro'`: `‖A‖_F · ‖A⁻¹‖_F` (requires square matrix)
 */
export function cond(
  matrix: DecompositionMatrixInput,
  pOrOptions?: CondNorm | (SVDOptions & { p?: CondNorm })
): number {
  const source = decompositionSource(matrix);
  const isObj = typeof pOrOptions === 'object' && pOrOptions !== null;
  const svdOpts = isObj ? pOrOptions : undefined;
  const p = isObj ? (pOrOptions.p ?? 2) : (pOrOptions ?? 2);

  if (p === 2 || p === -2) {
    // The condition number does not change when A is scaled.
    return svdScaled(
      source,
      (rows) => {
        const S = svdKernel(rows, { ...svdOpts }, false).S;
        let c: number;
        if (S.length === 0) {
          c = Infinity;
        } else if (p === 2) {
          c = S[S.length - 1] === 0 ? Infinity : S[0] / S[S.length - 1];
        } else {
          c = S[0] === 0 ? 0 : S[S.length - 1] / S[0];
        }
        return { value: c, S };
      },
      (c) => c
    );
  }

  let normKind: 1 | -1 | 'inf' | '-inf' | 'fro';
  if (p === 1) normKind = 1;
  else if (p === -1) normKind = -1;
  else if (p === Infinity || p === 'inf') normKind = 'inf';
  else if (p === -Infinity || p === '-inf') normKind = '-inf';
  else if (p === 'fro') normKind = 'fro';
  else {
    throw new TypeError(
      `cond: invalid norm order "${String(p)}" (expected 1, -1, 2, -2, Infinity, -Infinity, or 'fro')`
    );
  }

  const m = source.rows;
  const n = source.cols;
  if (m !== n) {
    throw notSquareError(`cond: matrix must be square for p=${String(p)} (got ${m}×${n})`);
  }
  if (n === 0) return Infinity;
  const rows = source.copyRows(false);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (Number.isNaN(rows[i][j])) return NaN;
      if (!Number.isFinite(rows[i][j])) return Infinity;
    }
  }

  const normA = condMatrixNorm(rows, normKind);
  if (normA === 0) return Infinity;

  let fac;
  try {
    fac = lu(rows);
  } catch {
    return Infinity;
  }

  const invRows: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const e = new Float64Array(n);
  for (let col = 0; col < n; col++) {
    e[col] = 1;
    const sol = luSolve(fac, e);
    e[col] = 0;
    for (let row = 0; row < n; row++) {
      if (!Number.isFinite(sol[row])) return Infinity;
      invRows[row][col] = sol[row];
    }
  }

  const normInv = condMatrixNorm(invRows, normKind);
  return normA * normInv;
}

/**
 * Compute matrix norm using SVD
 * Returns the spectral norm (largest singular value)
 */
export function norm2(matrix: DecompositionMatrixInput, options?: SVDOptions): number {
  return svdScaled(
    decompositionSource(matrix),
    (rows) => {
      const S = svdKernel(rows, { ...options }, false).S;
      return { value: S[0] || 0, S };
    },
    (s, e) => ldexp(s, -e)
  );
}

/**
 * Compute Frobenius norm using SVD
 * Equals sqrt(sum of squared singular values)
 */
export function normFro(matrix: DecompositionMatrixInput): number {
  const source = decompositionSource(matrix);
  return sqrtOfSumSquares(source.sumOfSquares(), () => source.copyRows(false).flat());
}
