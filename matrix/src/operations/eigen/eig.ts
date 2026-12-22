/**
 * Eigenvalue and Eigenvector Decomposition
 *
 * Implements eigenvalue computation using QR algorithm and
 * eigenvector extraction using inverse iteration.
 */

import { SQUARED, entryRange, eye, ldexp, pow2ScaleExponent } from '../common.js';
import {
  isRoundingSymmetric,
  repeatedEigenvalueReport,
  type RepeatedEigenvalue,
} from './eig-multiplicity.js';
import { decompositionInputToNestedArray, type DecompositionMatrixInput } from '../as-packed.js';
import { lu, luSolve } from '../triangular/lu.js';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';

export type { RepeatedEigenvalue };

/**
 * Result of eigenvalue decomposition
 */
export interface EigResult {
  /**
   * Each eigenvalue that occurs at least twice, with the count of its independent
   * eigenvectors. Empty when every eigenvalue is simple. Computed on first read, so `eigvals`
   * and `eig` pay nothing for it. This field is additive: `values`
   * and `vectors` are unchanged.
   */
  repeatedEigenvalues: RepeatedEigenvalue[];
  /** Eigenvalues (may be complex for non-symmetric matrices) */
  values: Array<{ re: number; im: number }>;
  /**
   * Eigenvectors as rows by default (`vectors[k]` is the eigenvector of `values[k]`),
   * or as columns when `vectorLayout: 'columns'` is requested. For a complex-conjugate
   * eigenvalue pair this holds the REAL PART — see {@link vectorsIm} for the imaginary part.
   */
  vectors: number[][];
  /**
   * Imaginary parts of the eigenvector rows (or columns when `vectorLayout: 'columns'`).
   * All-zero for real eigenvalues.
   */
  vectorsIm: number[][];
  /**
   * Left eigenvectors `y` satisfying `yᴴ A = λ yᴴ` (real part), present only when
   * `options.left === true`. Follows the same `vectorLayout` as {@link vectors}.
   */
  leftVectors?: number[][];
  /**
   * Imaginary parts of the left eigenvectors, present only when `options.left === true`.
   */
  leftVectorsIm?: number[][];
  /**
   * Whether the matrix is symmetric up to the rounding of its entries: every
   * `|a_ij - a_ji|` is at most `8 * n * eps * ||A||_F`. The test is relative, so it does
   * not depend on the scale of the matrix. The flag does not change the solver.
   */
  isSymmetric: boolean;
}

/**
 * Options for eigenvalue computation
 */
export interface EigOptions {
  /** QR iterations for one eigenvalue, default 1000 */
  maxIterations?: number;
  /** Convergence tolerance */
  tolerance?: number;
  /** Whether to compute right eigenvectors (default `true`). */
  computeVectors?: boolean;
  /** Alias for `computeVectors` (SciPy `right=True/False`). */
  right?: boolean;
  /** When `true`, also compute left eigenvectors `yᴴ A = λ yᴴ` (SciPy `left=True`). */
  left?: boolean;
  /** Optional right-hand matrix `B` for the generalized problem `A v = λ B v` (SciPy `b=B`). */
  b?: DecompositionMatrixInput;
  /** Layout for eigenvector matrices: `'rows'` (default, backward-compatible) or `'columns'` (NumPy/SciPy). */
  vectorLayout?: 'rows' | 'columns';
}

// =============================================================================
// General (non-symmetric) real eigendecomposition.
//
// Ported from the public-domain JAMA `EigenvalueDecomposition` (NIST/MathWorks)
// nonsymmetric path — `orthes` (Householder reduction to upper Hessenberg with
// accumulated transform) followed by `hqr2` (Francis double-shift implicit QR to
// the real Schur form, then back-substitution + back-transform to recover
// eigenvectors). This is the canonical EISPACK `orthes`/`hqr2` algorithm and is
// numerically robust for general real matrices. (A WASM `matrix_eig_general` kernel
// once mirrored this; it was removed 2026-07-01 as a scalar pessimization — eig runs
// in JS. See CHANGELOG / tools/benchmark/decomp-audit.)
//
// Replaces the previous ad-hoc `doubleShiftQR` + inverse-iteration path, which
// failed to converge on companion-style matrices (returned all-zero eigenvalues).
// =============================================================================

/** Machine epsilon for double precision (2^-52), matching JAMA's `eps`. */
const EIG_GEN_EPS = 2.220446049250313e-16;

/** Complex divide: (xr + i·xi) / (yr + i·yi) -> { r, i }. (JAMA `cdiv`.) */
function cdiv(xr: number, xi: number, yr: number, yi: number): { r: number; i: number } {
  let rr: number;
  let d: number;
  if (Math.abs(yr) > Math.abs(yi)) {
    rr = yi / yr;
    d = yr + rr * yi;
    return { r: (xr + rr * xi) / d, i: (xi - rr * xr) / d };
  } else {
    rr = yr / yi;
    d = yi + rr * yr;
    return { r: (rr * xr + xi) / d, i: (rr * xi - xr) / d };
  }
}

/**
 * Householder reduction of `H` (nn x nn, flat row-major) to upper Hessenberg
 * form, accumulating the orthogonal transform into `V` (identity on entry).
 * `ort` is scratch of length `nn`. (JAMA `orthes`; each reflector is applied to `V`
 * as it is formed, in place of the `ortran` pass.)
 */
function orthesGeneral(H: Float64Array, V: Float64Array, ort: Float64Array, nn: number): void {
  const low = 0;
  const high = nn - 1;

  for (let m = low + 1; m <= high - 1; m++) {
    let scale = 0.0;
    for (let i = m; i <= high; i++) {
      scale += Math.abs(H[i * nn + (m - 1)]);
    }
    if (scale !== 0.0) {
      let h = 0.0;
      for (let i = high; i >= m; i--) {
        ort[i] = H[i * nn + (m - 1)] / scale;
        h += ort[i] * ort[i];
      }
      let g = Math.sqrt(h);
      if (ort[m] > 0) g = -g;
      h = h - ort[m] * g;
      ort[m] = ort[m] - g;

      // H = (I - u·u'/h)·H·(I - u·u'/h)
      for (let j = m; j < nn; j++) {
        let f = 0.0;
        for (let i = high; i >= m; i--) f += ort[i] * H[i * nn + j];
        f = f / h;
        for (let i = m; i <= high; i++) H[i * nn + j] -= f * ort[i];
      }
      for (let i = 0; i <= high; i++) {
        let f = 0.0;
        for (let j = high; j >= m; j--) f += ort[j] * H[i * nn + j];
        f = f / h;
        for (let j = m; j <= high; j++) H[i * nn + j] -= f * ort[j];
      }
      // V = V·(I - u·u'/h). u and h are read before they are scaled back, so a column of
      // subnormal entries keeps full precision in V.
      for (let i = 0; i <= high; i++) {
        let f = 0.0;
        for (let j = high; j >= m; j--) f += ort[j] * V[i * nn + j];
        f = f / h;
        for (let j = m; j <= high; j++) V[i * nn + j] -= f * ort[j];
      }
      H[m * nn + (m - 1)] = scale * g;
    }
  }
}

/** The balance of a matrix before its eigendecomposition: see {@link balanceForEig}. */
export interface EigBalance {
  /** Row `i` of the permuted matrix is row `perm[i]` of the input. */
  perm: number[];
  /** First row and column of the active block of the permuted matrix. */
  low: number;
  /** Last row and column of the active block of the permuted matrix. */
  high: number;
  /** The power-of-2 scale of row and column `i` of the permuted matrix (1 outside the block). */
  scale: number[];
}

/** The scale of a row stays in [1 / BALANCE_SCALE_LIMIT, BALANCE_SCALE_LIMIT], so the square of a scaled eigenvector entry stays finite. */
const BALANCE_SCALE_LIMIT = 2 ** 200;

/**
 * The balance of a matrix before its eigendecomposition (EISPACK `balanc`, LAPACK `dgebal`
 * job `B`). The balanced matrix `B[i][j] = A[perm[i]][perm[j]] * scale[j] / scale[i]` is similar
 * to `A`, so it has the same eigenvalues.
 *
 * Step 1, permutation. A row with no nonzero entry off the diagonal, inside the active window,
 * goes to the bottom. A column with no nonzero entry off the diagonal, inside the active window,
 * goes to the top. The permuted matrix is block upper triangular. Its rows and columns
 * `low..high` are the active block, and each other diagonal entry is an eigenvalue. An entry that
 * couples the block to an isolated eigenvalue then does not mix into the QR steps (#1240).
 *
 * Step 2, scaling. Each row and column of the active block is scaled by a power of 2, which is
 * exact, until the off-diagonal sums of each row and its column are within a factor of 2. A huge
 * entry that couples two parts of the block then no longer sets the rounding of the small part.
 *
 * @param {number[][]} a A square matrix of finite numbers.
 * @returns {EigBalance} The permutation, the active block and the scale of each row.
 */
export function balanceForEig(a: number[][]): EigBalance {
  const n = a.length;
  const perm = Array.from({ length: n }, (_, i) => i);
  const at = (i: number, j: number): number => a[perm[i]][perm[j]];
  const swap = (i: number, j: number): void => {
    const t = perm[i];
    perm[i] = perm[j];
    perm[j] = t;
  };
  let low = 0;
  let high = n - 1;
  // Rows that isolate an eigenvalue go to the bottom.
  for (let found = true; found && high > 0;) {
    found = false;
    for (let j = high; j >= 0; j--) {
      let zero = true;
      for (let i = 0; i <= high && zero; i++) if (i !== j && at(j, i) !== 0) zero = false;
      if (zero) {
        swap(j, high);
        high--;
        found = true;
        break;
      }
    }
  }
  // Columns that isolate an eigenvalue go to the top.
  for (let found = true; found && low < high;) {
    found = false;
    for (let j = low; j <= high; j++) {
      let zero = true;
      for (let i = low; i <= high && zero; i++) if (i !== j && at(i, j) !== 0) zero = false;
      if (zero) {
        swap(j, low);
        low++;
        found = true;
        break;
      }
    }
  }
  // Scaling of the active block. Each pass lowers the sum c + r of some row by at least 5%, and
  // each scale stays inside the limit, so the loop ends.
  const scale = new Array<number>(n).fill(1);
  for (let changed = true; changed;) {
    changed = false;
    for (let i = low; i <= high; i++) {
      let c = 0;
      let r = 0;
      for (let j = low; j <= high; j++) {
        if (j === i) continue;
        c += Math.abs(at(j, i) * (scale[i] / scale[j]));
        r += Math.abs(at(i, j) * (scale[j] / scale[i]));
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
  return { perm, low, high, scale };
}

/** QR iterations allowed for one eigenvalue; convergent matrices need fewer than 30. */
const MAX_QR_ITERATIONS = 1000;

/**
 * General real non-symmetric eigendecomposition (JAMA `orthes` + `hqr2`).
 *
 * Returns an {@link EigResult}:
 *   - `values[j]` = eigenvalue `j` ({ re, im }), real eigenvalues first within
 *     each Schur block, complex-conjugate pairs adjacent;
 *   - `vectors[j]` / `vectorsIm[j]` = the real / imaginary parts of
 *     eigenvector `j`, unit-normalised (by the real 2-norm for real
 *     eigenvalues, by the complex 2-norm for complex-conjugate pairs). JAMA's
 *     `hqr2` already computes complex eigenvectors internally (EISPACK
 *     convention: the real and imaginary parts share two adjacent columns of
 *     the real transform `V`); `vectorsIm` exposes them instead of dropping
 *     them.
 *
 * The input `A` is not mutated.
 */
function eigGeneral(
  A: number[][],
  computeVectors: boolean,
  symmetric: boolean,
  maxIterations: number
): EigResult {
  const nn = A.length;
  const eps = EIG_GEN_EPS;
  // The solver works on the balanced matrix (balanceForEig). An entry that couples an isolated
  // eigenvalue then lies above the diagonal, out of the QR steps of the active block, and a huge
  // entry inside the block no longer sets the rounding of its small part. The eigenvectors are
  // scaled and permuted back at the end.
  const { perm, low: blockLow, high: blockHigh, scale } = balanceForEig(A);
  const B = perm.map((pi, i) => perm.map((pj, j) => A[pi][pj] * (scale[j] / scale[i])));
  // hqr2 squares the entries of the active block, so they are scaled into [2^-400, 2^400]. The
  // scale is that of the block: an isolated eigenvalue of 1e300 must not push a pair of order 1
  // below the square range. The exponent is capped so that no entry of the whole matrix leaves
  // 2^1000. Scaling by a power of 2 is exact; the eigenvalues are scaled back at the end.
  const range = entryRange(
    B.slice(blockLow, blockHigh + 1).map((row) => row.slice(blockLow, blockHigh + 1))
  );
  const whole = entryRange(B);
  const cap = whole.amax > 0 ? 1000 - Math.ceil(Math.log2(whole.amax)) : 0;
  const scE = range.finite ? Math.min(pow2ScaleExponent(range.amax, -SQUARED, SQUARED), cap) : 0;

  // Working Hessenberg/Schur matrix H, transform V, eigenvalue parts d/e.
  const H = new Float64Array(nn * nn);
  for (let i = 0; i < nn; i++) {
    for (let j = 0; j < nn; j++) H[i * nn + j] = ldexp(B[i][j], scE);
  }
  const V = new Float64Array(nn * nn);
  for (let i = 0; i < nn; i++) V[i * nn + i] = 1.0;
  const d = new Float64Array(nn);
  const e = new Float64Array(nn);
  const ort = new Float64Array(nn);

  // Reduce to Hessenberg form (accumulates into V).
  orthesGeneral(H, V, ort, nn);

  // --- hqr2: reduce Hessenberg to real Schur form ---------------------------
  const low = 0;
  const high = nn - 1;
  let exshift = 0.0;
  let p = 0.0;
  let q = 0.0;
  let r = 0.0;
  let s = 0.0;
  let z = 0.0;
  let t: number;
  let w: number;
  let x: number;
  let y: number;

  // Compute matrix norm.
  let norm = 0.0;
  for (let i = 0; i < nn; i++) {
    for (let j = Math.max(i - 1, 0); j < nn; j++) {
      norm += Math.abs(H[i * nn + j]);
    }
  }

  let nIdx = nn - 1;
  let iter = 0;
  while (nIdx >= low) {
    // Look for single small sub-diagonal element.
    let l = nIdx;
    while (l > low) {
      s = Math.abs(H[(l - 1) * nn + (l - 1)]) + Math.abs(H[l * nn + l]);
      // Both diagonal entries are zero: the scale is that of the neighbouring subdiagonal
      // entries (the LAPACK dlahqr rule). The norm of the whole matrix would erase the coupling
      // of a small block beside a huge entry (#1240).
      if (s === 0.0) {
        if (l >= 2) s += Math.abs(H[(l - 1) * nn + (l - 2)]);
        if (l + 1 <= nIdx) s += Math.abs(H[(l + 1) * nn + l]);
      }
      // <= so an exactly zero sub-diagonal deflates even when s is 0.
      if (Math.abs(H[l * nn + (l - 1)]) <= eps * s) break;
      l--;
    }

    if (l === nIdx) {
      // One root found.
      H[nIdx * nn + nIdx] = H[nIdx * nn + nIdx] + exshift;
      d[nIdx] = H[nIdx * nn + nIdx];
      e[nIdx] = 0.0;
      nIdx--;
      iter = 0;
    } else if (l === nIdx - 1) {
      // Two roots found.
      w = H[nIdx * nn + (nIdx - 1)] * H[(nIdx - 1) * nn + nIdx];
      p = (H[(nIdx - 1) * nn + (nIdx - 1)] - H[nIdx * nn + nIdx]) / 2.0;
      q = p * p + w;
      z = Math.sqrt(Math.abs(q));
      H[nIdx * nn + nIdx] = H[nIdx * nn + nIdx] + exshift;
      H[(nIdx - 1) * nn + (nIdx - 1)] = H[(nIdx - 1) * nn + (nIdx - 1)] + exshift;
      x = H[nIdx * nn + nIdx];

      if (q >= 0) {
        // Real pair.
        z = p >= 0 ? p + z : p - z;
        d[nIdx - 1] = x + z;
        d[nIdx] = d[nIdx - 1];
        if (z !== 0.0) d[nIdx] = x - w / z;
        e[nIdx - 1] = 0.0;
        e[nIdx] = 0.0;
        x = H[nIdx * nn + (nIdx - 1)];
        s = Math.abs(x) + Math.abs(z);
        p = x / s;
        q = z / s;
        r = Math.sqrt(p * p + q * q);
        p = p / r;
        q = q / r;

        // Row modification.
        for (let j = nIdx - 1; j < nn; j++) {
          z = H[(nIdx - 1) * nn + j];
          H[(nIdx - 1) * nn + j] = q * z + p * H[nIdx * nn + j];
          H[nIdx * nn + j] = q * H[nIdx * nn + j] - p * z;
        }
        // Column modification.
        for (let i = 0; i <= nIdx; i++) {
          z = H[i * nn + (nIdx - 1)];
          H[i * nn + (nIdx - 1)] = q * z + p * H[i * nn + nIdx];
          H[i * nn + nIdx] = q * H[i * nn + nIdx] - p * z;
        }
        // Accumulate transformations.
        for (let i = low; i <= high; i++) {
          z = V[i * nn + (nIdx - 1)];
          V[i * nn + (nIdx - 1)] = q * z + p * V[i * nn + nIdx];
          V[i * nn + nIdx] = q * V[i * nn + nIdx] - p * z;
        }
      } else {
        // Complex pair.
        d[nIdx - 1] = x + p;
        d[nIdx] = x + p;
        e[nIdx - 1] = z;
        e[nIdx] = -z;
      }
      nIdx = nIdx - 2;
      iter = 0;
    } else {
      // No convergence yet. Form shift.
      x = H[nIdx * nn + nIdx];
      y = 0.0;
      w = 0.0;
      if (l < nIdx) {
        y = H[(nIdx - 1) * nn + (nIdx - 1)];
        w = H[nIdx * nn + (nIdx - 1)] * H[(nIdx - 1) * nn + nIdx];
      }

      // Wilkinson's original ad hoc shift.
      if (iter === 10) {
        exshift += x;
        for (let i = low; i <= nIdx; i++) H[i * nn + i] -= x;
        s = Math.abs(H[nIdx * nn + (nIdx - 1)]) + Math.abs(H[(nIdx - 1) * nn + (nIdx - 2)]);
        x = y = 0.75 * s;
        w = -0.4375 * s * s;
      }
      // MATLAB's new ad hoc shift.
      if (iter === 30) {
        s = (y - x) / 2.0;
        s = s * s + w;
        if (s > 0) {
          s = Math.sqrt(s);
          if (y < x) s = -s;
          s = x - w / ((y - x) / 2.0 + s);
          for (let i = low; i <= nIdx; i++) H[i * nn + i] -= s;
          exshift += s;
          x = y = w = 0.964;
        }
      }

      iter = iter + 1;
      if (iter > maxIterations) throw new RangeError('eig: QR iteration did not converge');

      // Look for two consecutive small sub-diagonal elements.
      let m = nIdx - 2;
      while (m >= l) {
        z = H[m * nn + m];
        r = x - z;
        s = y - z;
        p = (r * s - w) / H[(m + 1) * nn + m] + H[m * nn + (m + 1)];
        q = H[(m + 1) * nn + (m + 1)] - z - r - s;
        r = H[(m + 2) * nn + (m + 1)];
        s = Math.abs(p) + Math.abs(q) + Math.abs(r);
        p = p / s;
        q = q / s;
        r = r / s;
        if (m === l) break;
        if (
          Math.abs(H[m * nn + (m - 1)]) * (Math.abs(q) + Math.abs(r)) <
          eps *
            (Math.abs(p) *
              (Math.abs(H[(m - 1) * nn + (m - 1)]) +
                Math.abs(z) +
                Math.abs(H[(m + 1) * nn + (m + 1)])))
        ) {
          break;
        }
        m--;
      }

      for (let i = m + 2; i <= nIdx; i++) {
        H[i * nn + (i - 2)] = 0.0;
        if (i > m + 2) H[i * nn + (i - 3)] = 0.0;
      }

      // Double QR step involving rows l:nIdx and columns m:nIdx.
      for (let k = m; k <= nIdx - 1; k++) {
        const notlast = k !== nIdx - 1;
        if (k !== m) {
          p = H[k * nn + (k - 1)];
          q = H[(k + 1) * nn + (k - 1)];
          r = notlast ? H[(k + 2) * nn + (k - 1)] : 0.0;
          x = Math.abs(p) + Math.abs(q) + Math.abs(r);
          // A zero bulge column needs no reflector at this k (EISPACK hqr2, `go to 260`). The test
          // belongs to this branch only: at k = m, `x` still holds the shift, and a shift of exactly
          // 0 skipped the whole QR step, so the iteration never moved (JAMA port defect, #1240).
          if (x === 0.0) continue;
          p = p / x;
          q = q / x;
          r = r / x;
        }
        s = Math.sqrt(p * p + q * q + r * r);
        if (p < 0) s = -s;
        if (s !== 0) {
          if (k !== m) {
            H[k * nn + (k - 1)] = -s * x;
          } else if (l !== m) {
            H[k * nn + (k - 1)] = -H[k * nn + (k - 1)];
          }
          p = p + s;
          x = p / s;
          y = q / s;
          z = r / s;
          q = q / p;
          r = r / p;

          // Row modification.
          for (let j = k; j < nn; j++) {
            p = H[k * nn + j] + q * H[(k + 1) * nn + j];
            if (notlast) {
              p = p + r * H[(k + 2) * nn + j];
              H[(k + 2) * nn + j] = H[(k + 2) * nn + j] - p * z;
            }
            H[k * nn + j] = H[k * nn + j] - p * x;
            H[(k + 1) * nn + j] = H[(k + 1) * nn + j] - p * y;
          }
          // Column modification.
          const colEnd = Math.min(nIdx, k + 3);
          for (let i = 0; i <= colEnd; i++) {
            p = x * H[i * nn + k] + y * H[i * nn + (k + 1)];
            if (notlast) {
              p = p + z * H[i * nn + (k + 2)];
              H[i * nn + (k + 2)] = H[i * nn + (k + 2)] - p * r;
            }
            H[i * nn + k] = H[i * nn + k] - p;
            H[i * nn + (k + 1)] = H[i * nn + (k + 1)] - p * q;
          }
          // Accumulate transformations.
          for (let i = low; i <= high; i++) {
            p = x * V[i * nn + k] + y * V[i * nn + (k + 1)];
            if (notlast) {
              p = p + z * V[i * nn + (k + 2)];
              V[i * nn + (k + 2)] = V[i * nn + (k + 2)] - p * r;
            }
            V[i * nn + k] = V[i * nn + k] - p;
            V[i * nn + (k + 1)] = V[i * nn + (k + 1)] - p * q;
          }
        }
      }
    }
  }

  for (let j = 0; j < nn; j++) {
    if (!Number.isFinite(ldexp(d[j], -scE)) || !Number.isFinite(ldexp(e[j], -scE))) {
      throw new RangeError('eig: an eigenvalue is not finite');
    }
  }

  // --- Back-substitute to find vectors of the upper triangular form ---------
  if (norm !== 0.0) {
    for (nIdx = nn - 1; nIdx >= 0; nIdx--) {
      p = d[nIdx];
      q = e[nIdx];

      if (q === 0) {
        // Real vector.
        let l = nIdx;
        H[nIdx * nn + nIdx] = 1.0;
        for (let i = nIdx - 1; i >= 0; i--) {
          w = H[i * nn + i] - p;
          r = 0.0;
          for (let j = l; j <= nIdx; j++) r += H[i * nn + j] * H[j * nn + nIdx];
          if (e[i] < 0.0) {
            z = w;
            s = r;
          } else {
            l = i;
            if (e[i] === 0.0) {
              H[i * nn + nIdx] = w !== 0.0 ? -r / w : -r / (eps * norm);
            } else {
              // Solve real equations.
              x = H[i * nn + (i + 1)];
              y = H[(i + 1) * nn + i];
              q = (d[i] - p) * (d[i] - p) + e[i] * e[i];
              t = (x * s - z * r) / q;
              H[i * nn + nIdx] = t;
              if (Math.abs(x) > Math.abs(z)) {
                H[(i + 1) * nn + nIdx] = (-r - w * t) / x;
              } else {
                H[(i + 1) * nn + nIdx] = (-s - y * t) / z;
              }
            }
            // Overflow control.
            t = Math.abs(H[i * nn + nIdx]);
            if (eps * t * t > 1) {
              for (let j = i; j <= nIdx; j++) H[j * nn + nIdx] = H[j * nn + nIdx] / t;
            }
          }
        }
      } else if (q < 0) {
        // Complex vector.
        let l = nIdx - 1;
        // Last vector component imaginary so matrix is triangular.
        if (Math.abs(H[nIdx * nn + (nIdx - 1)]) > Math.abs(H[(nIdx - 1) * nn + nIdx])) {
          H[(nIdx - 1) * nn + (nIdx - 1)] = q / H[nIdx * nn + (nIdx - 1)];
          H[(nIdx - 1) * nn + nIdx] = -(H[nIdx * nn + nIdx] - p) / H[nIdx * nn + (nIdx - 1)];
        } else {
          const cd = cdiv(0.0, -H[(nIdx - 1) * nn + nIdx], H[(nIdx - 1) * nn + (nIdx - 1)] - p, q);
          H[(nIdx - 1) * nn + (nIdx - 1)] = cd.r;
          H[(nIdx - 1) * nn + nIdx] = cd.i;
        }
        H[nIdx * nn + (nIdx - 1)] = 0.0;
        H[nIdx * nn + nIdx] = 1.0;
        for (let i = nIdx - 2; i >= 0; i--) {
          let ra = 0.0;
          let sa = 0.0;
          for (let j = l; j <= nIdx; j++) {
            ra += H[i * nn + j] * H[j * nn + (nIdx - 1)];
            sa += H[i * nn + j] * H[j * nn + nIdx];
          }
          w = H[i * nn + i] - p;
          if (e[i] < 0.0) {
            z = w;
            r = ra;
            s = sa;
          } else {
            l = i;
            if (e[i] === 0) {
              const cd = cdiv(-ra, -sa, w, q);
              H[i * nn + (nIdx - 1)] = cd.r;
              H[i * nn + nIdx] = cd.i;
            } else {
              // Solve complex equations.
              x = H[i * nn + (i + 1)];
              y = H[(i + 1) * nn + i];
              let vr = (d[i] - p) * (d[i] - p) + e[i] * e[i] - q * q;
              const vi = (d[i] - p) * 2.0 * q;
              if (vr === 0.0 && vi === 0.0) {
                vr =
                  eps *
                  norm *
                  (Math.abs(w) + Math.abs(q) + Math.abs(x) + Math.abs(y) + Math.abs(z));
              }
              const cd = cdiv(x * r - z * ra + q * sa, x * s - z * sa - q * ra, vr, vi);
              H[i * nn + (nIdx - 1)] = cd.r;
              H[i * nn + nIdx] = cd.i;
              if (Math.abs(x) > Math.abs(z) + Math.abs(q)) {
                H[(i + 1) * nn + (nIdx - 1)] =
                  (-ra - w * H[i * nn + (nIdx - 1)] + q * H[i * nn + nIdx]) / x;
                H[(i + 1) * nn + nIdx] =
                  (-sa - w * H[i * nn + nIdx] - q * H[i * nn + (nIdx - 1)]) / x;
              } else {
                const cd2 = cdiv(-r - y * H[i * nn + (nIdx - 1)], -s - y * H[i * nn + nIdx], z, q);
                H[(i + 1) * nn + (nIdx - 1)] = cd2.r;
                H[(i + 1) * nn + nIdx] = cd2.i;
              }
            }
            // Overflow control.
            t = Math.max(Math.abs(H[i * nn + (nIdx - 1)]), Math.abs(H[i * nn + nIdx]));
            if (eps * t * t > 1) {
              for (let j = i; j <= nIdx; j++) {
                H[j * nn + (nIdx - 1)] = H[j * nn + (nIdx - 1)] / t;
                H[j * nn + nIdx] = H[j * nn + nIdx] / t;
              }
            }
          }
        }
      }
    }

    // Back transformation to get eigenvectors of the original matrix.
    for (let j = nn - 1; j >= low; j--) {
      for (let i = low; i <= high; i++) {
        z = 0.0;
        const kEnd = Math.min(j, high);
        for (let k = low; k <= kEnd; k++) z += V[i * nn + k] * H[k * nn + j];
        V[i * nn + j] = z;
      }
    }
  }

  // An eigenvector y of the balanced matrix gives the eigenvector D y of the permuted matrix.
  if (computeVectors) {
    for (let i = 0; i < nn; i++) {
      if (scale[i] !== 1) for (let j = 0; j < nn; j++) V[i * nn + j] *= scale[i];
    }
  }

  // --- Assemble EigResult ---------------------------------------------------
  const values: Array<{ re: number; im: number }> = [];
  for (let j = 0; j < nn; j++) values.push({ re: ldexp(d[j], -scE), im: ldexp(e[j], -scE) });

  let vectors: number[][];
  let vectorsIm: number[][];
  if (computeVectors) {
    vectors = [];
    vectorsIm = [];
    for (let j = 0; j < nn;) {
      if (e[j] === 0.0) {
        // Real eigenvalue: emit the (real) eigenvector column, unit-normalised.
        const vec = new Array<number>(nn).fill(0);
        let colNorm = 0.0;
        for (let i = 0; i < nn; i++) colNorm += V[i * nn + j] * V[i * nn + j];
        colNorm = Math.sqrt(colNorm);
        if (colNorm > 1e-300) {
          for (let i = 0; i < nn; i++) vec[perm[i]] = V[i * nn + j] / colNorm;
        } else {
          for (let i = 0; i < nn; i++) vec[perm[i]] = V[i * nn + j];
        }
        vectors.push(vec);
        vectorsIm.push(new Array<number>(nn).fill(0));
        j++;
      } else {
        // Complex-conjugate pair at (j, j+1): hqr2 guarantees e[j] > 0 and
        // e[j+1] === -e[j] < 0 here, with the real/imaginary parts of the
        // eigenvector for values[j] = d[j] + i*e[j] stored in adjacent columns
        // V[:,j] (real) and V[:,j+1] (imaginary). The conjugate eigenvector
        // (for values[j+1] = d[j] - i*e[j]) shares the same real part with
        // negated imaginary part. Unit-normalise by the complex 2-norm.
        const vecRe = new Array<number>(nn).fill(0);
        const vecIm = new Array<number>(nn).fill(0);
        let colNorm = 0.0;
        for (let i = 0; i < nn; i++) {
          const re = V[i * nn + j];
          const im = V[i * nn + (j + 1)];
          colNorm += re * re + im * im;
        }
        colNorm = Math.sqrt(colNorm);
        if (colNorm > 1e-300) {
          for (let i = 0; i < nn; i++) {
            vecRe[perm[i]] = V[i * nn + j] / colNorm;
            vecIm[perm[i]] = V[i * nn + (j + 1)] / colNorm;
          }
        } else {
          for (let i = 0; i < nn; i++) {
            vecRe[perm[i]] = V[i * nn + j];
            vecIm[perm[i]] = V[i * nn + (j + 1)];
          }
        }
        vectors.push(vecRe);
        vectorsIm.push(vecIm);
        vectors.push(vecRe.slice());
        vectorsIm.push(vecIm.map((x) => -x));
        j += 2;
      }
    }
  } else {
    vectors = eye(nn);
    vectorsIm = Array.from({ length: nn }, () => new Array<number>(nn).fill(0));
  }

  const result = { values, vectors, vectorsIm, isSymmetric: symmetric } as EigResult;
  // The report factors the matrix, so it is computed on first read and cached. It reads the
  // matrix at the scale of the solver: the factorization squares entries, which underflows
  // for a tiny matrix and overflows for a huge one.
  let report: RepeatedEigenvalue[] | undefined;
  const scaledReport = (): RepeatedEigenvalue[] => {
    let balancedScale: number | undefined;
    if (blockLow > 0 || blockHigh < nn - 1) {
      // Couplings to a block isolated by balancing do not perturb its eigenvalues.
      balancedScale = 0;
      for (let i = 0; i < nn; i++) {
        if (i < blockLow || i > blockHigh) {
          balancedScale = Math.hypot(balancedScale, ldexp(B[i][i], scE));
          continue;
        }
        for (let j = blockLow; j <= blockHigh; j++) {
          balancedScale = Math.hypot(balancedScale, ldexp(B[i][j], scE));
        }
      }
    }
    if (scE === 0) return repeatedEigenvalueReport(A, values, symmetric, balancedScale);
    const scaled = repeatedEigenvalueReport(
      A.map((row) => row.map((x) => ldexp(x, scE))),
      values.map((v) => ({ re: ldexp(v.re, scE), im: ldexp(v.im, scE) })),
      symmetric,
      balancedScale
    );
    // The mean of the copies is a power-of-2 scaling of the unscaled mean: scale it back.
    return scaled.map((r) => ({
      ...r,
      value: { re: ldexp(r.value.re, -scE), im: ldexp(r.value.im, -scE) },
    }));
  };
  Object.defineProperty(result, 'repeatedEigenvalues', {
    enumerable: true,
    get: () => (report ??= scaledReport()),
  });
  return result;
}

/**
 * For a symmetric matrix whose spectrum spans many orders of magnitude, hqr2 can
 * return an eigenvalue that is slightly off even when the eigenvector is accurate.
 * A Rayleigh quotient on the computed eigenvector recovers the correct eigenvalue
 * (#1561 / mpmath ground truth at 1e15 scale).
 */
function refineSymmetricEigenvaluesRayleigh(A: number[][], result: EigResult): void {
  const n = A.length;
  let maxAbs = 0;
  for (const v of result.values) {
    maxAbs = Math.max(maxAbs, Math.hypot(v.re, v.im));
  }
  if (maxAbs < 1e6) return;
  let minRe = Infinity;
  for (const v of result.values) {
    if (v.im === 0) minRe = Math.min(minRe, Math.abs(v.re));
  }
  if (!Number.isFinite(minRe) || maxAbs / minRe < 1e6) return;
  for (let j = 0; j < result.values.length; j++) {
    const val = result.values[j]!;
    if (val.im !== 0) continue;
    if (Math.abs(val.re) > maxAbs * 1e-6) continue;
    const vr = result.vectors[j]!;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      let av = 0;
      for (let k = 0; k < n; k++) av += A[i]![k]! * vr[k]!;
      num += vr[i]! * av;
      den += vr[i]! * vr[i]!;
    }
    if (den > 0) result.values[j] = { re: num / den, im: 0 };
  }
}

/** Transpose a square n×n nested array. */
function transposeSquare(M: readonly (readonly number[])[]): number[][] {
  const n = M.length;
  const out: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) out[j][i] = M[i][j];
  }
  return out;
}

/**
 * Compute left eigenvectors `y` satisfying `yᴴ M = λ yᴴ` (matching `targetValues` order).
 * Since `yᴴ M = λ yᴴ` iff `Mᵀ conj(y) = λ conj(y)` iff `Mᵀ y = conj(λ) y`,
 * we compute right eigenvectors of `Mᵀ` and match each eigenvalue `targetValues[i]`
 * to `conj(eig(Mᵀ).values[j])` (equivalently taking `conj(v)` of the `λ`-eigenvector of `Mᵀ`).
 */
function computeLeftEigenvectors(
  M: number[][],
  targetValues: ReadonlyArray<{ re: number; im: number }>,
  maxIterations: number
): { leftVectors: number[][]; leftVectorsIm: number[][] } {
  const n = M.length;
  const Mt = transposeSquare(M);
  const symT = isRoundingSymmetric(Mt);
  const resT = eigGeneral(Mt, true, symT, maxIterations);
  const used = new Array<boolean>(n).fill(false);
  const leftVectors: number[][] = new Array(n);
  const leftVectorsIm: number[][] = new Array(n);

  for (let i = 0; i < n; i++) {
    const tv = targetValues[i];
    // Match `resT.values[j] ≈ tv`, then conjugate `v` so `conj(v)^H M = v^T M = tv v^T = tv conj(v)^H`.
    let bestJ = -1;
    let bestDist = Infinity;
    for (let j = 0; j < n; j++) {
      if (used[j]) continue;
      const d = Math.hypot(resT.values[j].re - tv.re, resT.values[j].im - tv.im);
      if (d < bestDist) {
        bestDist = d;
        bestJ = j;
      }
    }
    used[bestJ] = true;
    leftVectors[i] = resT.vectors[bestJ].slice();
    leftVectorsIm[i] = resT.vectorsIm[bestJ].map((v) => (v === 0 ? 0 : -v));
  }
  return { leftVectors, leftVectorsIm };
}

/**
 * Compute eigenvalues and eigenvectors of a square matrix
 * Uses QR algorithm with implicit shifts
 *
 * @param matrix - Square `DenseMatrix`, nested `number[][]`, square `Float64Array`, or `{ data, rows, cols }`.
 * @param options - Computation options (`computeVectors`, `right`, `left`, `b`, `vectorLayout`, `maxIterations`, `tolerance`).
 * @returns Eigenvalues and eigenvectors
 * @throws {TypeError} if `matrix` is not one of the accepted shapes, or a non-square `Float64Array`.
 * @throws {RangeError} if an entry is `NaN` or infinite.
 */
export function eig(matrix: DecompositionMatrixInput, options: EigOptions = {}): EigResult {
  // maxIterations bounds the QR iterations for one eigenvalue; tolerance is
  // accepted for API compatibility (hqr2 uses machine epsilon).
  const computeRight = options.right ?? options.computeVectors ?? true;
  const computeLeft = options.left === true;
  const vectorLayout = options.vectorLayout ?? 'rows';
  if (vectorLayout !== 'rows' && vectorLayout !== 'columns') {
    throw new TypeError(
      `eig: vectorLayout must be 'rows' or 'columns' (got "${String(vectorLayout)}")`
    );
  }
  const maxIterations =
    options.maxIterations === undefined ? MAX_QR_ITERATIONS : options.maxIterations;
  if (!(maxIterations === Infinity || Number.isInteger(maxIterations)) || maxIterations < 1) {
    throw new RangeError('eig: maxIterations must be a positive integer or Infinity');
  }

  const A = decompositionInputToNestedArray(matrix);

  const n = A.length;
  if (n === 0) {
    const emptyRes: EigResult = {
      values: [],
      vectors: [],
      vectorsIm: [],
      isSymmetric: true,
      repeatedEigenvalues: [],
    };
    if (computeLeft) {
      emptyRes.leftVectors = [];
      emptyRes.leftVectorsIm = [];
    }
    return emptyRes;
  }

  // Check dimensions
  for (let i = 0; i < n; i++) {
    if (A[i].length !== n) {
      throw notSquareError('Matrix must be square');
    }
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(A[i][j])) throw new RangeError('eig: matrix has a non-finite entry');
    }
  }

  // Generalized eigenvalue problem A v = λ B v when `options.b` is provided
  let workA = A;
  let bFac: ReturnType<typeof lu> | null = null;
  if (options.b !== undefined) {
    const B = decompositionInputToNestedArray(options.b);
    if (B.length !== n) {
      throw new RangeError(
        `eig: B must have the same dimensions as A (${n}×${n}, got ${B.length})`
      );
    }
    for (let i = 0; i < n; i++) {
      if (B[i].length !== n) {
        throw notSquareError('eig: B must be square');
      }
      for (let j = 0; j < n; j++) {
        if (!Number.isFinite(B[i][j])) throw new RangeError('eig: B has a non-finite entry');
      }
    }
    bFac = lu(B);
    // Compute M = B⁻¹ A column by column
    workA = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const colVec = new Float64Array(n);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) colVec[i] = A[i][j];
      const sol = luSolve(bFac, colVec);
      for (let i = 0; i < n; i++) workA[i][j] = sol[i];
    }
  }

  const symmetric = isRoundingSymmetric(workA);

  // Special cases
  if (n === 1) {
    const res1: EigResult = {
      values: [{ re: workA[0][0], im: 0 }],
      vectors: [[1]],
      vectorsIm: [[0]],
      isSymmetric: symmetric,
      repeatedEigenvalues: [],
    };
    if (computeLeft) {
      res1.leftVectors = [[1]];
      res1.leftVectorsIm = [[0]];
    }
    return res1;
  }

  const needRayleigh = symmetric && matrixHasHugeDynamicRange(workA);
  const result = eigGeneral(workA, computeRight || needRayleigh, symmetric, maxIterations);
  if (needRayleigh) refineSymmetricEigenvaluesRayleigh(workA, result);
  if (!computeRight && needRayleigh) {
    result.vectors = eye(n);
    result.vectorsIm = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  }

  if (computeLeft) {
    const left = computeLeftEigenvectors(workA, result.values, maxIterations);
    // For generalized problem A v = λ B v, `zᴴ (B⁻¹ A) = λ zᴴ` means `(B⁻ᴴ z)ᴴ A = λ (B⁻ᴴ z)ᴴ B`
    if (bFac !== null && options.b !== undefined) {
      const Bt = transposeSquare(decompositionInputToNestedArray(options.b));
      const btFac = lu(Bt);
      for (let i = 0; i < n; i++) {
        const yRe = luSolve(btFac, left.leftVectors[i]);
        const yIm = luSolve(btFac, left.leftVectorsIm[i]);
        let nrm2 = 0;
        for (let k = 0; k < n; k++) nrm2 += yRe[k] * yRe[k] + yIm[k] * yIm[k];
        const invNrm = nrm2 > 0 ? 1 / Math.sqrt(nrm2) : 1;
        left.leftVectors[i] = yRe.map((v) => v * invNrm);
        left.leftVectorsIm[i] = yIm.map((v) => v * invNrm);
      }
    }
    result.leftVectors =
      vectorLayout === 'columns' ? transposeSquare(left.leftVectors) : left.leftVectors;
    result.leftVectorsIm =
      vectorLayout === 'columns' ? transposeSquare(left.leftVectorsIm) : left.leftVectorsIm;
  }

  if (vectorLayout === 'columns') {
    result.vectors = transposeSquare(result.vectors);
    result.vectorsIm = transposeSquare(result.vectorsIm);
  }

  return result;
}

/** True when |entries| span ≥ 1e6 and the largest is ≥ 1e6 (G1 1e15 case). */
function matrixHasHugeDynamicRange(A: number[][]): boolean {
  let maxAbs = 0;
  let minAbs = Infinity;
  for (const row of A) {
    for (const x of row) {
      const a = Math.abs(x);
      if (a > maxAbs) maxAbs = a;
      if (a > 0 && a < minAbs) minAbs = a;
    }
  }
  return maxAbs >= 1e6 && Number.isFinite(minAbs) && maxAbs / minAbs >= 1e6;
}

/**
 * Compute only eigenvalues (faster, no eigenvector computation).
 * Supports generalized eigenvalues when `options.b` is supplied.
 */
export function eigvals(
  matrix: DecompositionMatrixInput,
  options?: Omit<EigOptions, 'computeVectors' | 'left' | 'right' | 'vectorLayout'>
): Array<{ re: number; im: number }> {
  return eig(matrix, { ...options, computeVectors: false, right: false, left: false }).values;
}

/**
 * Power iteration for dominant eigenvalue
 * Faster than full eigendecomposition when only largest eigenvalue needed
 */
export function powerIteration(
  matrix: DecompositionMatrixInput,
  options: { maxIterations?: number; tolerance?: number } = {}
): { value: number; vector: number[] } {
  const nested = decompositionInputToNestedArray(matrix);
  const { maxIterations = 1000, tolerance = 1e-12 } = options;
  const n = nested.length;

  // Random initial vector
  let v = Array.from({ length: n }, () => Math.random() - 0.5);

  // Normalize
  let norm = Math.sqrt(v.reduce((sum, x) => sum + x * x, 0));
  v = v.map((x) => x / norm);

  let eigenvalue = 0;
  let prevEigenvalue = 0;

  for (let iter = 0; iter < maxIterations; iter++) {
    // Matrix-vector multiply
    const w = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        w[i] += nested[i][j] * v[j];
      }
    }

    // Rayleigh quotient
    eigenvalue = v.reduce((sum, vi, i) => sum + vi * w[i], 0);

    // Normalize
    norm = Math.sqrt(w.reduce((sum, x) => sum + x * x, 0));
    v = w.map((x) => x / norm);

    // Check convergence
    if (Math.abs(eigenvalue - prevEigenvalue) < tolerance * Math.abs(eigenvalue)) {
      break;
    }
    prevEigenvalue = eigenvalue;
  }

  return { value: eigenvalue, vector: v };
}
