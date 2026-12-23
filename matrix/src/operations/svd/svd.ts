/**
 * Singular Value Decomposition (SVD)
 *
 * Implements SVD using Golub-Reinsch bidiagonalization and implicit QR.
 * A = U * S * V^T where:
 *   - U: m x m orthogonal matrix (left singular vectors)
 *   - S: m x n diagonal matrix (singular values)
 *   - V: n x n orthogonal matrix (right singular vectors)
 */

import {
  eye,
  householder,
  applyHouseholderLeft,
  applyHouseholderRight,
  ldexp,
  ldexpMatrix,
  entryRange,
  withPow2Scale,
  SQUARED,
  FOURTH,
} from '../common.js';
import { SQUARES_SAFE_MIN } from '@danielsimonjr/mathts-core';
import { sqrtOfSumSquares } from '../../types/dense/reduction.js';
import { applyGivensCols, givensRotation } from '../qr/givens.js';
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
 * Bidiagonalize the working copy B in place to B' = U' * A * V, where A is the
 * input. B must be a fresh copy: this function overwrites it.
 * Returns bidiagonal B, and orthogonal U, V
 */
function bidiagonalize(B: number[][]): { B: number[][]; U: number[][]; V: number[][] } {
  const m = B.length;
  const n = B[0].length;
  const U = eye(m);
  const V = eye(n);

  const minMN = Math.min(m, n);

  for (let k = 0; k < minMN; k++) {
    // Left Householder to zero out column below diagonal
    if (k < m - 1) {
      const col: number[] = [];
      for (let i = k; i < m; i++) {
        col.push(B[i][k]);
      }

      const { v, beta } = householder(col);

      if (beta !== 0) {
        applyHouseholderLeft(B, v, beta, k, k);
        applyHouseholderRight(U, v, beta, 0, k);
      }
    }

    // Right Householder to zero out row past superdiagonal
    if (k < n - 2) {
      const row: number[] = [];
      for (let j = k + 1; j < n; j++) {
        row.push(B[k][j]);
      }

      const { v, beta } = householder(row);

      if (beta !== 0) {
        applyHouseholderRight(B, v, beta, k, k + 1);
        applyHouseholderRight(V, v, beta, 0, k + 1);
      }
    }
  }

  // Clean up small values
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (i !== j && !(i + 1 === j && i < m - 1)) {
        B[i][j] = 0;
      }
    }
  }

  return { B, U, V };
}

/**
 * Golub-Kahan SVD step (implicit zero-shift QR)
 */
function svdStep(
  d: number[],
  e: number[],
  U: number[][],
  V: number[][],
  start: number,
  end: number
): void {
  const n = end - start + 1;
  if (n < 2) return;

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
    // Right rotation to zero g
    const { c: cs, s: sn } = givensRotation(f, g);

    if (k > start) {
      // The rotated value is the SIGNED quantity `cs*f - sn*g`, not its
      // magnitude. `givens` normalizes so that `cs*a - sn*b = ±sqrt(a^2+b^2)`;
      // storing the unsigned `sqrt(...)` here desynchronizes the bidiagonal
      // `d`/`e` representation from the actual rotated matrix that `U`/`V`
      // accumulate, which silently corrupts the decomposition.
      e[k - 1] = cs * f - sn * g;
    }

    f = cs * d[k] - sn * e[k];
    e[k] = sn * d[k] + cs * e[k];
    g = -sn * d[k + 1];
    d[k + 1] = cs * d[k + 1];

    // Update V
    applyGivensCols(V, cs, sn, k, k + 1, 0, V.length);

    // Left rotation to zero g
    const { c: cs2, s: sn2 } = givensRotation(f, g);

    // Signed rotated value (see the e[k-1] comment above).
    d[k] = cs2 * f - sn2 * g;
    f = cs2 * e[k] - sn2 * d[k + 1];
    d[k + 1] = sn2 * e[k] + cs2 * d[k + 1];

    if (k < end - 1) {
      g = -sn2 * e[k + 1];
      e[k + 1] = cs2 * e[k + 1];
    }

    // Update U
    applyGivensCols(U, cs2, sn2, k, k + 1, 0, U.length);
  }

  e[end - 1] = f;
}

/**
 * Handle zero on diagonal or superdiagonal
 */
function handleZero(
  d: number[],
  e: number[],
  _U: number[][],
  V: number[][],
  zeroIdx: number,
  isDiagonal: boolean,
  _tolerance: number
): void {
  const n = d.length;

  if (isDiagonal) {
    // Zero on diagonal - use Givens to chase superdiagonal to zero
    for (let k = zeroIdx; k < n - 1; k++) {
      const { c, s } = givensRotation(d[k + 1], e[k]);

      d[k + 1] = c * d[k + 1] - s * e[k];
      e[k] = 0;

      if (k < n - 2) {
        const temp = e[k + 1];
        e[k + 1] = c * temp;
        e[k] = -s * temp;
      }

      applyGivensCols(V, c, s, k + 1, k, 0, V.length);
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
    (src) => {
      const r = svdKernel(src, options);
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
 * The bidiagonal QR step forms fourth powers of the entries; its absolute deflation
 * cutoffs set no lower bound beyond the squared one. `call` returns its result and the
 * singular values of its kernel run. `unscale(r, e)` takes the result for 2^e · A back
 * to the result for A. The rank comes from the scaled values, so a singular value that
 * underflows when it is scaled back still counts.
 */
function svdScaled<T>(
  source: DecompositionSource,
  call: (src: DecompositionSource) => WithS<T>,
  unscale: (r: T, e: number) => T
): T {
  const rows = source.copyRows(false);
  return withPow2Scale<WithS<T>>(
    entryRange(rows),
    -SQUARED,
    FOURTH,
    (e) => {
      if (e === 0) return call(source);
      const scaledRows = rows.map((row) => row.slice());
      ldexpMatrix(scaledRows, e);
      const r = call(decompositionSource(scaledRows));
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

/** The SVD kernel, without scaling. */
function svdKernel(source: DecompositionSource, options: SVDOptions): SVDResult {
  const {
    maxIterations = DEFAULT_MAX_ITERATIONS,
    tolerance = DEFAULT_TOLERANCE,
    rankTolerance = 1e-10,
  } = options;
  const fullMatrices = options.fullMatrices ?? options.full_matrices ?? false;

  let m = source.rows;
  let n = source.cols;

  if (m === 0 || n === 0) {
    return { U: [], S: [], V: [], rank: 0 };
  }

  // Transpose if m < n for better numerical behavior. The kernel works on one
  // fresh copy of the input, which bidiagonalize overwrites in place.
  const transposed = m < n;
  if (transposed) {
    [m, n] = [n, m];
  }

  // Bidiagonalize
  const { B, U, V } = bidiagonalize(source.copyRows(transposed));

  // Extract diagonal and superdiagonal
  const minMN = Math.min(m, n);
  const d = new Array(minMN).fill(0);
  const e = new Array(minMN - 1).fill(0);

  for (let i = 0; i < minMN; i++) {
    d[i] = B[i][i];
    if (i < minMN - 1) {
      e[i] = B[i][i + 1];
    }
  }

  // Implicit QR iteration on bidiagonal
  let iter = 0;
  let end = minMN - 1;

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
        handleZero(d, e, U, V, i, true, tolerance);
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
    svdStep(d, e, U, V, start, end);
  }

  // Rank-deficiency fallback. The bidiagonal QR's exact-zero deflation
  // (`handleZero`) is unreliable — for a matrix with an exactly-zero singular
  // value it can leave the superdiagonal unfolded, yielding a wrong σ and V (it
  // returns σ₁ = √5 instead of 5 for [[1,2],[2,4]]). When we detect a zero
  // singular value, recompute the whole decomposition with the robust one-sided
  // Jacobi SVD, which is correct for rank-deficient inputs. Full-rank matrices
  // (the overwhelmingly common case) never trigger this and keep the fast path.
  let dFinal = d;
  let uFinal = U;
  let vFinal = V;
  const maxAbsD = d.reduce((mx, x) => Math.max(mx, Math.abs(x)), 0);
  if (maxAbsD > 0 && d.some((x) => Math.abs(x) <= rankTolerance * maxAbsD)) {
    // bidiagonalize consumed its copy, so the fallback takes a new one from the source.
    const jac = jacobiSVD(source.copyRows(transposed));
    dFinal = jac.d;
    uFinal = jac.U;
    vFinal = jac.V;
  }

  // Ensure positive singular values
  for (let i = 0; i < dFinal.length; i++) {
    if (dFinal[i] < 0) {
      dFinal[i] = -dFinal[i];
      for (let j = 0; j < vFinal.length; j++) {
        vFinal[j][i] = -vFinal[j][i];
      }
    }
  }

  // Sort singular values in descending order
  const indices = Array.from({ length: dFinal.length }, (_, i) => i);
  indices.sort((a, b) => dFinal[b] - dFinal[a]);

  const sortedS = indices.map((i) => dFinal[i]);
  const sortedU = uFinal.map((row) => indices.map((i) => row[i]));
  const sortedV = vFinal.map((row) => indices.map((i) => row[i]));

  // Compute rank
  const maxS = sortedS[0] || 0;
  let rank = 0;
  for (const s of sortedS) {
    if (s > rankTolerance * maxS) {
      rank++;
    }
  }

  // Handle transposition. The thin factor is always the larger-dimension side
  // (internally m ≥ n, so sortedU is m×n thin and sortedV is n×n square);
  // fullMatrices completes it to a square orthonormal basis — the extra columns
  // multiply zero rows of the rectangular Σ, so A = U·Σ·Vᵀ holds exactly.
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
 * Compute only singular values (faster than full SVD)
 */
export function singularValues(
  matrix: DecompositionMatrixInput,
  options?: Omit<SVDOptions, 'fullMatrices'>
): number[] {
  return svdScaled(
    decompositionSource(matrix),
    (src) => {
      const S = svdKernel(src, { ...options }).S;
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
    (src) => {
      const r = svdKernel(src, options ?? {});
      return { value: pinvOfSvd(r, src.rows, src.cols, options), S: r.S };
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
    (src) => {
      const res = svdKernel(src, options ?? {});
      return { value: lowRankOfSvd(res, src.rows, src.cols, r), S: res.S };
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
      (src) => {
        const S = svdKernel(src, { ...svdOpts }).S;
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
    (src) => {
      const S = svdKernel(src, { ...options }).S;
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
