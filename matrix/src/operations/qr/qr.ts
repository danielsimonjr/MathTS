/**
 * QR Decomposition (DenseMatrix primitive)
 *
 * Classical Gram-Schmidt with re-orthogonalisation. Adequate for the
 * well-conditioned matrices that arise in the tensor wrappers + the
 * `randomTensor` orthogonal-distribution code path. For pathological
 * matrices the Householder QR implemented in `WASMBackend.qrDecompositionJS`
 * is preferable, but Gram-Schmidt suffices for the current call sites.
 *
 * Two modes:
 *   - 'reduced' (thin QR): Q is (m × k), R is (k × n), k = min(m, n).
 *   - 'full'             : Q is (m × m), R is (m × n).
 *
 * In 'reduced' mode A = Q · R reconstructs A to within `1e-12`.
 * Q's columns are orthonormal (Qᵀ · Q = I_k); R is upper-triangular.
 */

import { DenseMatrix } from '../../types/DenseMatrix.js';
import { gemmF64 } from '../../types/dense/gemm-f64.js';
import { decompositionInputToDenseMatrix, type DecompositionMatrixInput } from '../as-packed.js';
import {
  BLOCKED_DECOMP_BLOCK_SIZE,
  blockedGemmF64,
  shouldUseBlockedWasm,
} from '../blocked-gemm.js';
import { ldexp, scaleDense, entryRange, withPow2Scale, ABS_CUTOFF_LO, SQUARED } from '../common.js';

/**
 * Result of `qr`: the factors Q and R, where A = Q · R.
 */
export interface QRResult {
  /** Orthonormal Q factor. Reduced: (m × k); full/complete: (m × m). */
  Q: DenseMatrix;
  /** Upper-triangular R factor. Reduced: (k × n); full/complete: (m × n). */
  R: DenseMatrix;
}

/**
 * Result of `qr` when `mode: 'r'` is requested.
 */
export interface QRRResult {
  /** Upper-triangular R factor of shape `(min(m, n) × n)`. */
  R: DenseMatrix;
}

/**
 * Result of `qr` when `mode: 'raw'` is requested (LAPACK `dgeqrf` / NumPy convention).
 */
export interface QRRawResult {
  /**
   * Column-major packed Householder factors `h` of shape `(n × m)`:
   * row `j` holds column `j` of the transformed matrix (`h[j][i]` = `R[i, j]` for `i <= j`
   * and Householder reflector tail entries for `i > j`, with implicit leading 1).
   */
  h: DenseMatrix;
  /** Scaling factors `tau` of length `min(m, n)` for each Householder reflector `I - tau[j] v_j v_jᵀ`. */
  tau: number[];
}

/**
 * Supported modes for {@link qr}.
 */
export type QRMode = 'reduced' | 'full' | 'complete' | 'r' | 'raw';

/**
 * Options for `qr`.
 */
export interface QROptions {
  /** `'reduced'` (default, thin QR), `'full'`/`'complete'` (square Q), `'r'` (R only), or `'raw'` (Householder `(h, tau)`). */
  mode?: QRMode;
}

const VALID_QR_MODES = new Set<string>(['reduced', 'full', 'complete', 'r', 'raw']);

/**
 * Compute LAPACK `dgeqrf`-compatible Householder QR in raw `(h, tau)` format.
 * `h` has shape `(n × m)` matching NumPy `np.linalg.qr(A, mode='raw')`.
 */
function qrRawKernel(aFlat: Float64Array, m: number, n: number): QRRawResult {
  const k = Math.min(m, n);
  // Store in column-major layout H[j * m + i] = A[i, j], so H is an (n × m) matrix!
  const hData = new Float64Array(n * m);
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      hData[j * m + i] = aFlat[i * n + j];
    }
  }
  const tau = new Array<number>(k).fill(0);

  for (let j = 0; j < k; j++) {
    const colBase = j * m;
    // Compute 2-norm of tail H[j..m-1, j] using scaled sum of squares
    let scale = 0;
    for (let i = j; i < m; i++) {
      const a = Math.abs(hData[colBase + i]);
      if (a > scale) scale = a;
    }
    if (scale === 0) {
      tau[j] = 0;
      continue;
    }
    let tailSq = 0;
    for (let i = j + 1; i < m; i++) {
      const t = hData[colBase + i] / scale;
      tailSq += t * t;
    }
    if (tailSq === 0) {
      tau[j] = 0;
      continue;
    }
    const diagScaled = hData[colBase + j] / scale;
    const norm = scale * Math.sqrt(diagScaled * diagScaled + tailSq);
    const diag = hData[colBase + j];
    // LAPACK dlarfg convention: beta = -copysign(norm, diag)
    const beta = diag >= 0 ? -norm : norm;
    const v0 = diag - beta;
    const tauJ = (beta - diag) / beta;
    tau[j] = tauJ;
    hData[colBase + j] = beta;
    for (let i = j + 1; i < m; i++) {
      hData[colBase + i] /= v0;
    }

    // Apply reflector H_j = I - tauJ * v * v^T to remaining columns c = j+1..n-1
    for (let c = j + 1; c < n; c++) {
      const cBase = c * m;
      let dot = hData[cBase + j]; // v[0] = 1
      for (let i = j + 1; i < m; i++) {
        dot += hData[colBase + i] * hData[cBase + i];
      }
      const factor = tauJ * dot;
      hData[cBase + j] -= factor;
      for (let i = j + 1; i < m; i++) {
        hData[cBase + i] -= factor * hData[colBase + i];
      }
    }
  }

  return { h: new DenseMatrix(n, m, hData), tau };
}

/**
 * Replace column `col` of column-major `Qcm` with a unit vector orthogonal to
 * all previously computed columns `0 .. col - 1` (used for rank-deficient columns).
 */
function orthonormalizeFallbackColumn(Qcm: Float64Array, m: number, col: number): void {
  const colOff = col * m;
  for (let trial = 0; trial < m; trial++) {
    for (let i = 0; i < m; i++) Qcm[colOff + i] = i === trial ? 1 : 0;
    for (let pass = 0; pass < 2; pass++) {
      for (let q = 0; q < col; q++) {
        const qOff = q * m;
        let dot = 0;
        for (let i = 0; i < m; i++) dot += Qcm[qOff + i] * Qcm[colOff + i];
        for (let i = 0; i < m; i++) Qcm[colOff + i] -= dot * Qcm[qOff + i];
      }
    }
    let n2 = 0;
    for (let i = 0; i < m; i++) n2 += Qcm[colOff + i] * Qcm[colOff + i];
    const nrm = Math.sqrt(n2);
    if (nrm > 1e-12) {
      for (let i = 0; i < m; i++) Qcm[colOff + i] /= nrm;
      return;
    }
  }
}

/** Minimum `k = min(m, n)` to engage pure-JS blocked CGS2 via `gemmF64`. */
const QR_BLOCKED_JS_MIN_K = 64;

/**
 * Blocked classical Gram-Schmidt with re-orthogonalisation (BCGS2).
 *
 * Orthonormalises panels of width `nb` in place and projects the trailing
 * columns `W[:, jEnd:n]` twice via GEMM (`Q1ᵀ · W2` and `W2 -= Q1 · R12`).
 * When `useWasm` is true (`k >= 256` and WASM ready), routes GEMMs through
 * `blockedGemmF64` (WASM SIMD); otherwise calls pure-JS `gemmF64` directly
 * (zero WASM calls, honoring threshold and deterministic contracts).
 */
function qrBlockedStep1(
  aFlat: Float64Array,
  Qcm: Float64Array,
  R: Float64Array,
  m: number,
  n: number,
  k: number,
  rankCutoff: number,
  useWasm: boolean
): void {
  const nb = useWasm ? BLOCKED_DECOMP_BLOCK_SIZE : k >= 192 ? BLOCKED_DECOMP_BLOCK_SIZE : 32;
  const W = new Float64Array(aFlat);

  for (let jb = 0; jb < k; jb += nb) {
    const b = Math.min(nb, k - jb);
    const jEnd = jb + b;

    // --- Orthonormalise panel W[:, jb:jEnd] via CGS2 ---
    for (let c = 0; c < b; c++) {
      const colIdx = jb + c;
      const off = colIdx * m;
      for (let i = 0; i < m; i++) {
        Qcm[off + i] = W[i * n + colIdx];
      }

      // Pass 1 against prior columns inside this panel.
      for (let q = jb; q < colIdx; q++) {
        const qOff = q * m;
        let dot = 0;
        for (let i = 0; i < m; i++) dot += Qcm[qOff + i] * Qcm[off + i];
        R[q * n + colIdx] = dot;
        for (let i = 0; i < m; i++) Qcm[off + i] -= dot * Qcm[qOff + i];
      }

      // Pass 2 (re-orthogonalisation).
      for (let q = jb; q < colIdx; q++) {
        const qOff = q * m;
        let dot = 0;
        for (let i = 0; i < m; i++) dot += Qcm[qOff + i] * Qcm[off + i];
        R[q * n + colIdx] += dot;
        for (let i = 0; i < m; i++) Qcm[off + i] -= dot * Qcm[qOff + i];
      }

      let normSq = 0;
      for (let i = 0; i < m; i++) normSq += Qcm[off + i] * Qcm[off + i];
      const norm = Math.sqrt(normSq);

      if (norm <= rankCutoff) {
        R[colIdx * n + colIdx] = 0;
        orthonormalizeFallbackColumn(Qcm, m, colIdx);
      } else {
        R[colIdx * n + colIdx] = norm;
        const inv = 1 / norm;
        for (let i = 0; i < m; i++) Qcm[off + i] *= inv;
      }
    }

    // --- Project trailing columns W[:, jEnd:n] via two-pass GEMM ---
    if (jEnd < n) {
      const rem = n - jEnd;
      // Columns jb..jEnd-1 of column-major Qcm form row-major Q1ᵀ (b × m).
      const q1t = Qcm.subarray(jb * m, jEnd * m);
      const q1 = new Float64Array(m * b);
      for (let i = 0; i < m; i++) {
        const dst = i * b;
        for (let c = 0; c < b; c++) {
          q1[dst + c] = q1t[c * m + i];
        }
      }

      const w2 = new Float64Array(m * rem);
      for (let i = 0; i < m; i++) {
        const src = i * n + jEnd;
        const dst = i * rem;
        for (let j = 0; j < rem; j++) {
          w2[dst + j] = W[src + j];
        }
      }

      // Pass 1: R12_1 = Q1ᵀ · W2; W2 -= Q1 · R12_1
      const q1tOwned = useWasm ? new Float64Array(q1t) : q1t;
      const r1 = useWasm ? blockedGemmF64(q1tOwned, b, m, w2, rem) : gemmF64(q1t, w2, b, m, rem);
      const p1 = useWasm ? blockedGemmF64(q1, m, b, r1, rem) : gemmF64(q1, r1, m, b, rem);
      for (let idx = 0; idx < w2.length; idx++) {
        w2[idx] -= p1[idx];
      }

      // Pass 2 (re-orthogonalisation): dR = Q1ᵀ · W2
      const r2 = useWasm ? blockedGemmF64(q1tOwned, b, m, w2, rem) : gemmF64(q1t, w2, b, m, rem);
      for (let c = 0; c < b; c++) {
        const rOff = (jb + c) * n + jEnd;
        const bOff = c * rem;
        for (let j = 0; j < rem; j++) {
          R[rOff + j] = r1[bOff + j] + r2[bOff + j];
        }
      }

      if (jEnd < k) {
        const p2 = useWasm ? blockedGemmF64(q1, m, b, r2, rem) : gemmF64(q1, r2, m, b, rem);
        for (let i = 0; i < m; i++) {
          const dst = i * n + jEnd;
          const sOff = i * rem;
          for (let j = 0; j < rem; j++) {
            W[dst + j] = w2[sOff + j] - p2[sOff + j];
          }
        }
      }
    }
  }
}

/**
 * Compute the QR decomposition of `A` such that `A = Q · R`.
 *
 * When `min(m, n) >= 256` and the WASM multiply backend is active, runs a
 * blocked CGS2 variant whose trailing column projections dispatch through
 * the synchronous WASM SIMD GEMM.
 *
 * @param A    - `DenseMatrix`, nested `number[][]`, square `Float64Array`, or `{ data, rows, cols }`.
 * @param opts - Optional mode selector (`'reduced'`, `'full'`, `'complete'`, `'r'`, or `'raw'`).
 */
export function qr(
  A: DecompositionMatrixInput,
  opts?: { mode?: 'reduced' | 'full' | 'complete' }
): QRResult;
export function qr(A: DecompositionMatrixInput, opts: { mode: 'r' }): QRRResult;
export function qr(A: DecompositionMatrixInput, opts: { mode: 'raw' }): QRRawResult;
export function qr(
  A: DecompositionMatrixInput,
  opts?: QROptions
): QRResult | QRRResult | QRRawResult;
export function qr(
  A: DecompositionMatrixInput,
  opts?: QROptions
): QRResult | QRRResult | QRRawResult {
  const dense = decompositionInputToDenseMatrix(A);
  const mode: QRMode = opts?.mode ?? 'reduced';
  if (!VALID_QR_MODES.has(mode)) {
    throw new TypeError(
      `qr: invalid mode "${String(mode)}" (expected 'reduced', 'full', 'complete', 'r', or 'raw')`
    );
  }
  const m = dense.rows;
  const n = dense.cols;
  const k = Math.min(m, n);

  if (m === 0 || n === 0) {
    if (mode === 'r') {
      return { R: DenseMatrix.zeros(k, n) };
    }
    if (mode === 'raw') {
      return { h: DenseMatrix.zeros(n, m), tau: [] };
    }
    if (mode === 'full' || mode === 'complete') {
      return {
        Q: DenseMatrix.identity(m),
        R: DenseMatrix.zeros(m, n),
      };
    }
    return {
      Q: DenseMatrix.zeros(m, k),
      R: DenseMatrix.zeros(k, n),
    };
  }

  const aFlat = dense.toFloat64Array();
  if (mode === 'raw') {
    return qrRawKernel(aFlat, m, n);
  }

  const kernelMode: 'reduced' | 'full' =
    mode === 'full' || mode === 'complete' ? 'full' : 'reduced';

  // Gram-Schmidt squares the entries, and its rank cutoffs are absolute, so the window
  // is [2^ABS_CUTOFF_LO, 2^SQUARED] (#1104). R is scaled back; Q is scale-free.
  const fullResult = withPow2Scale(entryRange(aFlat), ABS_CUTOFF_LO, SQUARED, (e) => {
    if (e === 0) return qrKernel(aFlat, m, n, kernelMode);
    const r = qrKernel(
      aFlat.map((v) => ldexp(v, e)),
      m,
      n,
      kernelMode
    );
    return { Q: r.Q, R: scaleDense(r.R, -e) };
  });

  if (mode === 'r') {
    return { R: fullResult.R };
  }
  return fullResult;
}

/** The Gram-Schmidt QR kernel on a row-major m×n array, without scaling. */
function qrKernel(aFlat: Float64Array, m: number, n: number, mode: 'reduced' | 'full'): QRResult {
  const k = Math.min(m, n);

  // A column whose residual norm is below 1e-14 is dependent on the earlier columns. For
  // a largest entry below 1 the cutoff is relative to it, so a small matrix does not lose
  // a column (#1125); above 1 it stays 1e-14.
  let amax = 0;
  for (let i = 0; i < aFlat.length; i++) if (Math.abs(aFlat[i]) > amax) amax = Math.abs(aFlat[i]);
  const rankCutoff = 1e-14 * Math.min(1, amax);

  // Column-major scratch space for Q: index Qcm[i + j * m] for row i, col j.
  // We allocate width `m` for full mode (need m × m), else `k` (m × k).
  const qWidth = mode === 'full' ? m : k;
  const Qcm = new Float64Array(m * qWidth);
  // R is upper-triangular (k × n) in reduced mode, (m × n) in full mode.
  const rRows = mode === 'full' ? m : k;
  const R = new Float64Array(rRows * n);

  // ---------------------------------------------------------------------------
  // Step 1: Orthonormalise the first `k` columns of A via classical
  // Gram-Schmidt with one re-orthogonalisation pass (blocked GEMM when
  // k >= 64, routing through WASM SIMD when k >= 256 and WASM is ready).
  // ---------------------------------------------------------------------------
  const useWasmBlocked = shouldUseBlockedWasm(k);
  if (useWasmBlocked || k >= QR_BLOCKED_JS_MIN_K) {
    qrBlockedStep1(aFlat, Qcm, R, m, n, k, rankCutoff, useWasmBlocked);
  } else {
    for (let j = 0; j < k; j++) {
      // Copy column j of A (row-major aFlat) into column j of Qcm.
      const jOff = j * m;
      for (let i = 0; i < m; i++) {
        Qcm[jOff + i] = aFlat[i * n + j];
      }

      // First Gram-Schmidt pass: orthogonalise against previously computed
      // q columns and accumulate the inner-product into R.
      for (let q = 0; q < j; q++) {
        const qOff = q * m;
        let dot = 0;
        for (let i = 0; i < m; i++) dot += Qcm[qOff + i] * Qcm[jOff + i];
        R[q * n + j] = dot;
        for (let i = 0; i < m; i++) Qcm[jOff + i] -= dot * Qcm[qOff + i];
      }

      // Re-orthogonalisation pass for numerical stability. Add corrections
      // into R as well (so A = Q·R holds to high precision).
      for (let q = 0; q < j; q++) {
        const qOff = q * m;
        let dot = 0;
        for (let i = 0; i < m; i++) dot += Qcm[qOff + i] * Qcm[jOff + i];
        R[q * n + j] += dot;
        for (let i = 0; i < m; i++) Qcm[jOff + i] -= dot * Qcm[qOff + i];
      }

      // Normalise and record the diagonal of R.
      let norm = 0;
      for (let i = 0; i < m; i++) norm += Qcm[jOff + i] * Qcm[jOff + i];
      norm = Math.sqrt(norm);
      R[j * n + j] = norm;

      if (norm <= rankCutoff) {
        // Rank-deficient column: choose a unit vector orthogonal to the
        // previously computed q columns.
        orthonormalizeFallbackColumn(Qcm, m, j);
        // R[j*n+j] stays at 0 for the rank-deficient column.
        R[j * n + j] = 0;
      } else {
        const inv = 1 / norm;
        for (let i = 0; i < m; i++) Qcm[jOff + i] *= inv;
      }

      // For wide matrices (n > k), project trailing columns A[:, k..n-1]
      // through q_j using unit-stride row-major reads on aFlat.
      // (Columns c < k are computed directly during the CGS2 passes above.)
      if (k < n) {
        const rOff = j * n;
        for (let i = 0; i < m; i++) {
          const qij = Qcm[jOff + i];
          const aOff = i * n;
          for (let c = k; c < n; c++) {
            R[rOff + c] += qij * aFlat[aOff + c];
          }
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Step 2 (full mode only): extend Q with extra orthonormal columns to
  // make Q square (m × m).
  // ---------------------------------------------------------------------------
  if (mode === 'full' && k < m) {
    // Add canonical basis vectors and re-orthogonalise against existing columns.
    let nextCol = k;
    for (let trial = 0; trial < m && nextCol < m; trial++) {
      // Reset target column to e_trial.
      for (let i = 0; i < m; i++) Qcm[i + nextCol * m] = i === trial ? 1 : 0;
      // Orthogonalise against q_0..q_{nextCol-1} (twice).
      for (let pass = 0; pass < 2; pass++) {
        for (let q = 0; q < nextCol; q++) {
          let dot = 0;
          for (let i = 0; i < m; i++) dot += Qcm[i + q * m] * Qcm[i + nextCol * m];
          for (let i = 0; i < m; i++) Qcm[i + nextCol * m] -= dot * Qcm[i + q * m];
        }
      }
      let norm = 0;
      for (let i = 0; i < m; i++) norm += Qcm[i + nextCol * m] * Qcm[i + nextCol * m];
      norm = Math.sqrt(norm);
      if (norm > 1e-12) {
        for (let i = 0; i < m; i++) Qcm[i + nextCol * m] /= norm;
        nextCol++;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Convert Qcm (column-major, m × qWidth) back to row-major Float64Array
  // using 32×32 cache-tiled transpose.
  // ---------------------------------------------------------------------------
  const qRowMajor = new Float64Array(m * qWidth);
  const TILE = 32;
  for (let i0 = 0; i0 < m; i0 += TILE) {
    const iEnd = i0 + TILE < m ? i0 + TILE : m;
    for (let j0 = 0; j0 < qWidth; j0 += TILE) {
      const jEnd = j0 + TILE < qWidth ? j0 + TILE : qWidth;
      for (let j = j0; j < jEnd; j++) {
        const colOff = j * m;
        for (let i = i0; i < iEnd; i++) {
          qRowMajor[i * qWidth + j] = Qcm[colOff + i];
        }
      }
    }
  }

  return {
    Q: new DenseMatrix(m, qWidth, qRowMajor),
    R: new DenseMatrix(rRows, n, R),
  };
}
