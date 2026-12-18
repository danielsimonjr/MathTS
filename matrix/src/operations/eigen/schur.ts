/**
 * Schur Decomposition — Francis QR with double shifts (Slice 6.1)
 *
 * Computes the real Schur decomposition A = Q · T · Q^T where:
 *   - Q is orthogonal (Q^T · Q = I)
 *   - T is quasi-upper-triangular (real Schur form): diagonal blocks are
 *     1×1 (real eigenvalue) or 2×2 (complex-conjugate eigenvalue pair)
 *
 * Algorithm: Householder reduction to upper Hessenberg form followed by
 * Francis double-shift implicit QR iteration (Golub & Van Loan §7.5).
 *
 * References:
 *   Golub & Van Loan (2013) "Matrix Computations," 4th ed., §7.5.
 *   Higham (2008) "Functions of Matrices: Theory and Computation," §1.
 */

import { DenseMatrix } from '../../types/DenseMatrix.js';
import { decompositionSource, type DecompositionMatrixInput } from '../as-packed.js';
import {
  eye,
  cloneMatrix,
  ldexpMatrix,
  entryRange,
  withPow2Scale,
  FOURTH,
  householder,
  applyHouseholderLeft,
  applyHouseholderRight,
} from '../common.js';
import { applyGivensRight, givensRotation } from '../qr/givens.js';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function hessenbergReduce(A: number[][]): { H: number[][]; Q: number[][] } {
  const n = A.length;
  const H = cloneMatrix(A);
  const Q = eye(n);

  for (let k = 0; k < n - 2; k++) {
    const x: number[] = [];
    for (let i = k + 1; i < n; i++) x.push(H[i][k]);

    const { v, beta } = householder(x);

    if (beta !== 0) {
      applyHouseholderLeft(H, v, beta, k + 1, k);
      applyHouseholderRight(H, v, beta, 0, k + 1);
      applyHouseholderRight(Q, v, beta, 0, k + 1);
    }
  }

  // Zero out below-subdiagonal entries (numerical cleanup)
  for (let i = 0; i < n; i++) for (let j = 0; j < i - 1; j++) H[i][j] = 0;

  return { H, Q };
}

function applyGivensLeft(
  A: number[][],
  c: number,
  s: number,
  i: number,
  k: number,
  startCol: number
): void {
  const n = A[0].length;
  for (let j = startCol; j < n; j++) {
    const temp = c * A[i][j] - s * A[k][j];
    A[k][j] = s * A[i][j] + c * A[k][j];
    A[i][j] = temp;
  }
}

function qrStepSingle(H: number[][], Q: number[][], start: number, end: number): void {
  const a = H[end - 1][end - 1];
  const b = H[end - 1][end];
  const c = H[end][end - 1];
  const d = H[end][end];

  const trace = a + d;
  const det = a * d - b * c;
  const disc = trace * trace - 4 * det;

  let shift: number;
  if (disc >= 0) {
    const sqrtDisc = Math.sqrt(disc);
    const e1 = (trace + sqrtDisc) / 2;
    const e2 = (trace - sqrtDisc) / 2;
    shift = Math.abs(e1 - d) < Math.abs(e2 - d) ? e1 : e2;
  } else {
    shift = d;
  }

  qrStepSingleShift(H, Q, start, end, shift);
}

function qrStepDouble(H: number[][], Q: number[][], start: number, end: number): void {
  // Francis double-shift: chase the bulge introduced by (H-s1*I)(H-s2*I)
  // where s1, s2 are the eigenvalues of the trailing 2x2 block.
  const n = H.length;
  const a = H[end - 1][end - 1];
  const b = H[end - 1][end];
  const c = H[end][end - 1];
  const d = H[end][end];

  const s = a + d;
  const t = a * d - b * c;

  let x =
    H[start][start] * H[start][start] +
    H[start][start + 1] * H[start + 1][start] -
    s * H[start][start] +
    t;
  let y = H[start + 1][start] * (H[start][start] + H[start + 1][start + 1] - s);
  let z = H[start + 1][start] * H[start + 2][start + 1];

  for (let k = start; k <= end - 2; k++) {
    const { v, beta } = householder([x, y, z]);

    const q = Math.max(start, k - 1);

    for (let j = q; j < n; j++) {
      let dot = v[0] * H[k][j] + v[1] * H[k + 1][j] + v[2] * H[k + 2][j];
      dot *= beta;
      H[k][j] -= dot * v[0];
      H[k + 1][j] -= dot * v[1];
      H[k + 2][j] -= dot * v[2];
    }

    const r = Math.min(k + 4, end + 1);
    for (let i = 0; i < r; i++) {
      let dot = v[0] * H[i][k] + v[1] * H[i][k + 1] + v[2] * H[i][k + 2];
      dot *= beta;
      H[i][k] -= dot * v[0];
      H[i][k + 1] -= dot * v[1];
      H[i][k + 2] -= dot * v[2];
    }

    for (let i = 0; i < n; i++) {
      let dot = v[0] * Q[i][k] + v[1] * Q[i][k + 1] + v[2] * Q[i][k + 2];
      dot *= beta;
      Q[i][k] -= dot * v[0];
      Q[i][k + 1] -= dot * v[1];
      Q[i][k + 2] -= dot * v[2];
    }

    x = H[k + 1][k];
    y = H[k + 2][k];
    if (k < end - 2) z = H[k + 3][k];
  }

  const { c: gc, s: gs } = givensRotation(x, y);
  applyGivensLeft(H, gc, gs, end - 1, end, end - 2);
  applyGivensRight(H, gc, gs, end - 1, end, 0);
  applyGivensRight(Q, gc, gs, end - 1, end, 0);
}

/**
 * An implicit single-shift QR sweep across the active block `[start, end]` with
 * an explicit shift `μ` (the bulge chase mirrors {@link qrStepSingle}, which only
 * covers a 2×2 block). Used for the exceptional shift below; a valid shifted QR
 * step, so it preserves `H = QᵀAQ`.
 */
function qrStepSingleShift(
  H: number[][],
  Q: number[][],
  start: number,
  end: number,
  shift: number
): void {
  let x = H[start][start] - shift;
  let y = H[start + 1][start];
  for (let k = start; k < end; k++) {
    const { c: gc, s: gs } = givensRotation(x, y);
    applyGivensLeft(H, gc, gs, k, k + 1, Math.max(0, k - 1));
    applyGivensRight(H, gc, gs, k, k + 1, 0);
    applyGivensRight(Q, gc, gs, k, k + 1, 0);
    if (k < end - 1) {
      x = H[k + 1][k];
      y = H[k + 2][k];
    }
  }
}

/**
 * Ad-hoc "exceptional" shift used to break a stall. When the trailing block's
 * eigenvalues are symmetric about the shift centre the normal double-shift
 * produces a degenerate bulge (leading column ≈ 0) and never deflates; offsetting
 * `H[end][end]` by a fraction of the local sub-diagonal magnitude perturbs the
 * shift away from that symmetry (EISPACK/`hqr`-style). Applied via a single
 * implicit sweep, which restarts convergence.
 */
function exceptionalShift(H: number[][], start: number, end: number): number {
  const sub1 = Math.abs(H[end][end - 1]);
  const sub2 = end - 1 > start ? Math.abs(H[end - 1][end - 2]) : 0;
  return H[end][end] + 0.75 * (sub1 + sub2);
}

/**
 * Standardize a trailing 2×2 diagonal block at rows/cols (p, p+1).
 *
 * The real Schur form keeps a 2×2 diagonal block ONLY for a complex-conjugate
 * eigenvalue pair; a 2×2 block with **real** eigenvalues must be triangularized
 * so its diagonal shows those eigenvalues. Applies the similarity Givens rotation
 * whose first column is the eigenvector of one real eigenvalue — this zeros the
 * sub-diagonal entry `H[p+1][p]` and puts the eigenvalues on the diagonal, while
 * accumulating the rotation into Q so `Q·T·Qᵀ = A` is preserved. No-op for a
 * complex-conjugate pair (negative discriminant) or an already-triangular block.
 *
 * Without this step a real 2×2 block is silently accepted unreduced, so the
 * diagonal (and hence the eigenvalues read from T) is wrong even though the
 * reconstruction `Q·T·Qᵀ = A` still holds — the reason the reconstruction-only
 * tests missed it.
 */
function standardize2x2Block(H: number[][], Q: number[][], p: number): void {
  const q = p + 1;
  const a = H[p][p];
  const b = H[p][q];
  const c = H[q][p];
  const d = H[q][q];
  if (c === 0) return; // already upper triangular
  const half = (a - d) / 2;
  const disc = half * half + b * c;
  if (disc < 0) return; // complex-conjugate pair: valid real-Schur 2×2 block
  const z = Math.sqrt(disc);
  const lambda = (a + d) / 2 + (half >= 0 ? z : -z);
  // Eigenvector of `lambda` from the larger row of (M − λI), for stability.
  const r0 = Math.hypot(a - lambda, b);
  const r1 = Math.hypot(c, d - lambda);
  let u0: number;
  let u1: number;
  if (r0 >= r1) {
    u0 = b;
    u1 = lambda - a;
  } else {
    u0 = lambda - d;
    u1 = c;
  }
  const norm = Math.hypot(u0, u1);
  if (norm === 0) return;
  // The existing helpers apply the similarity G^T·H·G with G = [[cs, sn], [-sn, cs]]
  // (G's first column is [cs, -sn]); set that equal to the eigenvector direction.
  const cs = u0 / norm;
  const sn = -u1 / norm;
  applyGivensLeft(H, cs, sn, p, q, 0);
  applyGivensRight(H, cs, sn, p, q, 0);
  applyGivensRight(Q, cs, sn, p, q, 0);
  H[q][p] = 0; // enforce an exact zero against round-off
}

/**
 * Compute the real Schur decomposition of a square real matrix from a 2-D
 * array. Returns H (quasi-upper-triangular) and Q (orthogonal accumulator).
 */
function schurRaw(
  A: number[][],
  maxIterations: number,
  tolerance: number
): { H: number[][]; Q: number[][] } {
  const n = A.length;

  if (n === 1) {
    return { H: [[A[0][0]]], Q: [[1]] };
  }

  // The QR shifts form fourth powers of the entries, so the window is 2^±FOURTH (#1104).
  // T is scaled back and Q is scale-free. The caller's array is never changed.
  return withPow2Scale(entryRange(A), -FOURTH, FOURTH, (e) => {
    if (e === 0) return schurKernel(A, maxIterations, tolerance);
    const scaledA = cloneMatrix(A);
    ldexpMatrix(scaledA, e);
    const res = schurKernel(scaledA, maxIterations, tolerance);
    ldexpMatrix(res.H, -e);
    return res;
  });
}

/** The smallest normal double: LAPACK `SAFMIN`. */
const SAFMIN = 2.2250738585072014e-308;

/**
 * True when the subdiagonal entry `H[i][i-1]` (i ≥ 1) is negligible, so that the block
 * boundary between rows `i-1` and `i` is a block boundary of the quasi-triangular form.
 *
 * The test is the one of LAPACK `dlahqr` (Ahues and Tisseur, LAWN 122): the entry is compared
 * with the diagonal as before, then with the product of the four entries of the 2×2 window,
 * so a large superdiagonal entry keeps a tiny subdiagonal entry (#1171). `[[10, -1e14],
 * [1e-12, 10]]` has eigenvalues 10 ± 10i; its subdiagonal entry is 1e-13 of the diagonal, but
 * the block is far from triangular.
 *
 * Both comparisons are written as `!(x > y)`, so a NaN (a non-finite entry) takes the result of
 * the old test (#1104).
 *
 * Shared by the deflation of `schurKernel` and by the readers of the Schur form
 * (`sqrtm`, `logm`), which must find the blocks that Schur left standing.
 *
 * @internal
 */
export function negligibleSubdiagonal(H: number[][], i: number, tolerance = 1e-12): boolean {
  const h = Math.abs(H[i][i - 1]);
  if (h === 0) return true;
  const diagSum = Math.abs(H[i - 1][i - 1]) + Math.abs(H[i][i]);
  if (diagSum === 0) return h <= SAFMIN;
  if (!(h <= tolerance * diagSum)) return false;

  const upper = Math.abs(H[i - 1][i]);
  const ab = Math.max(h, upper);
  const ba = Math.min(h, upper);
  const diagAbs = Math.abs(H[i][i]);
  const diagDiff = Math.abs(H[i - 1][i - 1] - H[i][i]);
  const aa = Math.max(diagAbs, diagDiff);
  const bb = Math.min(diagAbs, diagDiff);
  const s = aa + ab;
  return !(ba * (ab / s) > Math.max(SAFMIN, tolerance * (bb * (aa / s))));
}

/** The Schur kernel of `schurRaw`, for n ≥ 2, without scaling. */
function schurKernel(
  A: number[][],
  maxIterations: number,
  tolerance: number
): { H: number[][]; Q: number[][] } {
  const n = A.length;
  const { H, Q } = hessenbergReduce(A);

  let end = n - 1;
  let iter = 0;
  // QR sweeps since the last deflation. A stalled double-shift (degenerate bulge
  // on eigenvalues symmetric about the shift centre) makes no progress; after a
  // few stalled sweeps we inject an exceptional shift to break it.
  let iterSinceDeflation = 0;
  const EXCEPTIONAL_EVERY = 10;

  while (end > 0 && iter < maxIterations) {
    const endBefore = end;

    // Deflation: zero out negligible subdiagonal entries
    let start = end;
    while (start > 0) {
      if (negligibleSubdiagonal(H, start, tolerance)) {
        H[start][start - 1] = 0;
        break;
      }
      start--;
    }

    if (start === end) {
      end--;
    } else if (start === end - 1) {
      // Trailing 2×2 block: triangularize it if its eigenvalues are real
      // (a complex-conjugate pair is left as a valid real-Schur 2×2 block).
      standardize2x2Block(H, Q, start);
      end -= 2;
    } else if (iterSinceDeflation > 0 && iterSinceDeflation % EXCEPTIONAL_EVERY === 0) {
      // Stalled: perturb the shift to restart convergence.
      qrStepSingleShift(H, Q, start, end, exceptionalShift(H, start, end));
    } else if (end - start >= 2) {
      qrStepDouble(H, Q, start, end);
    } else {
      qrStepSingle(H, Q, start, end);
    }

    iterSinceDeflation = end < endBefore ? 0 : iterSinceDeflation + 1;
    iter++;
  }

  return { H, Q };
}

// ---------------------------------------------------------------------------
// Public types and API
// ---------------------------------------------------------------------------

/**
 * Result of the real Schur decomposition, where A = Q · T · Qᵀ.
 */
export interface SchurResult {
  /** Orthogonal factor Q (Q^T · Q = I, Q · Q^T = I). */
  Q: DenseMatrix;
  /** Quasi-upper-triangular Schur form T (real Schur form). */
  T: DenseMatrix;
}

/**
 * Options for the real Schur decomposition. They control the QR iteration.
 */
export interface SchurOptions {
  /** Maximum QR iterations (default: 1000). */
  maxIterations?: number;
  /** Deflation tolerance (default: 1e-12). */
  tolerance?: number;
}

/**
 * Compute the real Schur decomposition of a square matrix:
 *   A = Q · T · Q^T
 *
 * T is quasi-upper-triangular (real Schur form): 1×1 diagonal blocks for
 * real eigenvalues and 2×2 blocks for complex-conjugate pairs. Q is
 * orthogonal.
 *
 * For matrices with all real eigenvalues, T is upper triangular with
 * eigenvalues on the diagonal. For matrices with complex-conjugate eigenvalue
 * pairs, the corresponding 2×2 diagonal block has the form
 *   [[a, b], [-b, a]]  (approximately)
 * and the complex pair is  a ± bi.
 *
 * @param A - Square `DenseMatrix`, nested `number[][]`, square `Float64Array`, or `{ data, rows, cols }`.
 * @param opts - Optional algorithm parameters.
 * @returns { Q, T } satisfying Q · T · Q^T ≈ A.
 * @throws Error if A is not square.
 * @throws {TypeError} if `A` is not one of the accepted matrix shapes.
 */
export function matrixSchur(A: DecompositionMatrixInput, opts?: SchurOptions): SchurResult {
  const source = decompositionSource(A);
  const n = source.rows;
  if (n !== source.cols) {
    throw notSquareError(`matrixSchur: matrix must be square (got ${source.rows}×${source.cols})`);
  }
  if (n === 0) {
    return {
      Q: DenseMatrix.zeros(0, 0),
      T: DenseMatrix.zeros(0, 0),
    };
  }

  const maxIterations = opts?.maxIterations ?? 1000;
  const tolerance = opts?.tolerance ?? 1e-12;

  const Aarr = source.copyRows(false);
  const { H, Q } = schurRaw(Aarr, maxIterations, tolerance);

  const n2 = n * n;
  const qData = new Float64Array(n2);
  const tData = new Float64Array(n2);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      qData[i * n + j] = Q[i][j];
      tData[i * n + j] = H[i][j];
    }
  }

  return {
    Q: new DenseMatrix(n, n, qData),
    T: new DenseMatrix(n, n, tData),
  };
}

// ---------------------------------------------------------------------------
// Internal export for logm.ts and sqrtm.ts
// ---------------------------------------------------------------------------

/**
 * Low-level Schur decomposition on a 2-D number array.
 * Returns mutable H and Q arrays suitable for further in-place operations.
 * @internal
 */
export function schurInternal(
  A: number[][],
  maxIterations = 1000,
  tolerance = 1e-12
): { H: number[][]; Q: number[][] } {
  return schurRaw(A, maxIterations, tolerance);
}
