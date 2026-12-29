import { mathTyped, Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  complexDivideParts,
  ABS_CUTOFF_LO,
  SQUARED,
  entryRange,
  ldexp,
  pow2ScaleExponent,
} from '@danielsimonjr/mathts-core/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { singularValues as matrixSingularValues } from '@danielsimonjr/mathts-matrix';
import {
  convertToUnitScale,
  derivedUnitScale,
  isUnitValue,
  matrixRows,
  normalizeLimits,
  normalizeScalarUnit,
  wrapUnit,
  type NumericOrUnit,
  type ScientificVector,
  type VectorMatrix,
  vectorCoordinates,
} from '@danielsimonjr/mathts-matrix/internal';
import { matrixVector, vectorResult, type OutputMatrix } from '../../shared/vector-transform.js';
import { BoundedSimplex } from '../../numeric/mathprog/lp-simplex.js';
import { readLinearConstraints } from '../../numeric/mathprog/program-inputs.js';
import type { ProgramMultipliers } from '../../numeric/mathprog/qp-active-set.js';
import { interiorPointQp, solveQuadprog } from '../../numeric/mathprog/quadratic-program.js';
import { assertKnownOptions } from '../../numeric/optimize/validation.js';
type f64 = number;
type i32 = number;
import { linsolve } from './root-finding.js';

// =============================================================================
// Other Numerical Methods
// =============================================================================

/**
 * A copy of `A` scaled by an exact power of 2 so that its largest entry is inside
 * [2^-20, 2^400]. The pivot tests of `rank` (with an explicit tolerance) and of the
 * `nullspace` elimination compare to an absolute cutoff, so a matrix of tiny entries
 * reads as zero (#1122). A matrix inside the window, or one with a NaN or infinite
 * entry, is copied unchanged.
 */
function scaledCopyForAbsoluteCutoff(A: number[][]): number[][] {
  const range = entryRange(A);
  const e = range.finite ? pow2ScaleExponent(range.amax, ABS_CUTOFF_LO, SQUARED) : 0;
  return e === 0 ? A.map((row) => row.slice()) : A.map((row) => row.map((v) => ldexp(v, e)));
}

/**
 * Rank of a matrix of finite entries by the singular values, and the cutoff that gave it: the
 * number of singular values above `max(S) * max(m, n) * eps` (NumPy `matrix_rank`). The cutoff
 * is relative to the matrix, so it is the same for a matrix and for any multiple of it (#1157).
 * Use the SVD when the cheaper rank bounds are inconclusive.
 */
function svdRankOf(M: number[][]): { rank: i32; cut: f64 } {
  const s = matrixSingularValues(M);
  let largest = 0;
  for (let i = 0; i < s.length; i++) if (s[i] > largest) largest = s[i];
  const cut = largest * Math.max(M.length, M[0].length) * Number.EPSILON;
  let r = 0;
  for (let i = 0; i < s.length; i++) if (s[i] > cut) r++;
  return { rank: r, cut };
}

/** Distance of the QR decision from the singular-value cutoff that it must keep (a factor). */
const QRCP_MARGIN = 2;

/**
 * The rank that {@link svdRankOf} gives, from a Householder QR with column pivoting, or `null`
 * when the QR cannot certify it. Rank `r` is certified by two bounds on the singular values `s`
 * of `M` (`R11` is the leading `r x r` block of the triangular factor, `R22` the rest):
 *
 * - `s[r+1] <= ||R22||F` : a trailing block with `||R22||F <= cut / MARGIN` leaves no more than
 *   `r` singular values above the cutoff. The cutoff is at least `max(m, n) * eps * rho`, with
 *   `rho` the largest column norm, because `s[1] >= rho`.
 * - `s[r] >= 1 / ||inv(R11)||F` : `R11` is a submatrix of `M` after the column permutation, so its
 *   smallest singular value bounds `s[r]` from below. The cutoff is at most
 *   `max(m, n) * eps * ||M||F`, because `s[1] <= ||M||F`. Both bounds keep the factor MARGIN
 *   for the rounding error of the QR.
 *
 * A matrix with a singular value near the cutoff fails a bound and goes to the SVD.
 * `cut` is the upper bound of the cutoff, for the pivot test of `nullspace`.
 */
function qrcpRankOf(M: number[][]): { rank: i32; cut: f64 } | null {
  const m = M.length;
  const n = M[0].length;
  const p = Math.min(m, n);
  const a = new Float64Array(m * n); // column-major
  const colNorm2 = new Float64Array(n); // squared norm of the part of a column not yet reduced
  let total = 0;
  let maxColNorm2 = 0;
  for (let j = 0; j < n; j++) {
    let sum = 0;
    for (let i = 0; i < m; i++) {
      const v = M[i][j];
      a[i + j * m] = v;
      sum += v * v;
    }
    colNorm2[j] = sum;
    total += sum;
    if (sum > maxColNorm2) maxColNorm2 = sum;
  }
  const scale = Math.max(m, n) * Number.EPSILON;
  const cutLower = (scale * Math.sqrt(maxColNorm2)) / QRCP_MARGIN;
  const cutUpper = scale * Math.sqrt(total);
  const tailLimit = cutLower * cutLower;

  let r = p;
  for (let k = 0; k < p; k++) {
    let tail = 0;
    for (let j = k; j < n; j++) tail += colNorm2[j];
    if (tail <= tailLimit) {
      r = k;
      break;
    }
    let pivot = k;
    for (let j = k + 1; j < n; j++) if (colNorm2[j] > colNorm2[pivot]) pivot = j;
    if (pivot !== k) {
      const ok = k * m;
      const op = pivot * m;
      for (let i = 0; i < m; i++) {
        const t = a[ok + i];
        a[ok + i] = a[op + i];
        a[op + i] = t;
      }
      const t = colNorm2[k];
      colNorm2[k] = colNorm2[pivot];
      colNorm2[pivot] = t;
    }
    // Householder reflector of a[k.., k]; the reduced column keeps its R entry on top.
    const ok = k * m;
    let norm2 = 0;
    for (let i = k; i < m; i++) norm2 += a[ok + i] * a[ok + i];
    const alpha = a[ok + k] > 0 ? -Math.sqrt(norm2) : Math.sqrt(norm2);
    a[ok + k] -= alpha;
    let vv = 0;
    for (let i = k; i < m; i++) vv += a[ok + i] * a[ok + i];
    for (let j = k + 1; j < n; j++) {
      const oj = j * m;
      let dot = 0;
      for (let i = k; i < m; i++) dot += a[ok + i] * a[oj + i];
      const f = (2 * dot) / vv;
      a[oj + k] -= f * a[ok + k];
      let sum = 0;
      for (let i = k + 1; i < m; i++) {
        const v = a[oj + i] - f * a[ok + i];
        a[oj + i] = v;
        sum += v * v;
      }
      colNorm2[j] = sum;
    }
    a[ok + k] = alpha;
  }
  if (r === 0) return { rank: 0, cut: cutUpper };

  // Lower bound of s[r]: 1 / ||inv(R11)||F, with R11 = a[0..r, 0..r] upper triangular.
  const x = new Float64Array(r);
  let inverse2 = 0;
  for (let j = 0; j < r; j++) {
    x[j] = 1 / a[j + j * m];
    inverse2 += x[j] * x[j];
    for (let i = j - 1; i >= 0; i--) {
      let sum = 0;
      for (let l = i + 1; l <= j; l++) sum += a[i + l * m] * x[l];
      x[i] = -sum / a[i + i * m];
      inverse2 += x[i] * x[i];
    }
  }
  if (!(1 / Math.sqrt(inverse2) > QRCP_MARGIN * cutUpper)) return null;
  return { rank: r, cut: cutUpper };
}

/** Rank and cutoff of a matrix of finite entries: the QR decision when certain, else the SVD. */
function rankAndCutoff(M: number[][]): { rank: i32; cut: f64 } {
  return qrcpRankOf(M) ?? svdRankOf(M);
}

/** Dot product of two row prefixes. Independent sums avoid a long dependency chain. */
function rowDot(a: Float64Array, b: Float64Array, n: number): number {
  let p = 0,
    q = 0,
    r = 0,
    s = 0,
    i = 0;
  for (; i + 3 < n; i += 4) {
    p += a[i] * b[i];
    q += a[i + 1] * b[i + 1];
    r += a[i + 2] * b[i + 2];
    s += a[i + 3] * b[i + 3];
  }
  for (; i < n; i++) p += a[i] * b[i];
  return p + q + (r + s);
}

/**
 * A successful Cholesky factorization of A Aᵀ − shift I certifies full row rank.
 * The shift covers dot product and Cholesky rounding (both of order n eps ||A||F²)
 * and dominates the squared SVD cutoff, which is at most (n eps)² ||A||F².
 * Near a rank boundary, or outside the safe range for squares, leave the decision
 * to scaled pivoted QR and SVD. A failed pivot never establishes rank deficiency.
 */
function fullRowRank(A: number[][], m: number, n: number): boolean {
  const rows = new Array<Float64Array>(m);
  const lower = new Array<Float64Array>(m);
  let norm2 = 0;
  // Form only the lower triangle of the Gram matrix. The diagonal blocks
  // supply its trace, so we can check the scale before the larger products.
  for (let i = 0; i < m; i++) {
    if (A[i].length !== n) return false;
    const x = new Float64Array(A[i]);
    rows[i] = x;
    const li = new Float64Array(i + 1);
    lower[i] = li;
    for (let j = i - (i % 3); j <= i; j++) li[j] = rowDot(x, rows[j], n);
    norm2 += li[i];
  }
  const shift = 32 * n * Number.EPSILON * norm2;
  if (!(shift > Number.MIN_VALUE / Number.EPSILON && Number.isFinite(shift))) return false;
  // Reuse the six input loads for nine products in each off-diagonal tile.
  for (let i = 3; i < m; i += 3) {
    if (i + 3 > m) {
      for (let k = i; k < m; k++)
        for (let j = 0; j < i; j++) lower[k][j] = rowDot(rows[k], rows[j], n);
      break;
    }
    const a0 = rows[i];
    const a1 = rows[i + 1];
    const a2 = rows[i + 2];
    for (let j = 0; j < i; j += 3) {
      const b0 = rows[j];
      const b1 = rows[j + 1];
      const b2 = rows[j + 2];
      let p00 = 0;
      let p01 = 0;
      let p02 = 0;
      let p10 = 0;
      let p11 = 0;
      let p12 = 0;
      let p20 = 0;
      let p21 = 0;
      let p22 = 0;
      for (let k = 0; k < n; k++) {
        const x0 = a0[k],
          y0 = b0[k];
        const x1 = a1[k],
          y1 = b1[k];
        const x2 = a2[k],
          y2 = b2[k];
        p00 += x0 * y0;
        p01 += x0 * y1;
        p02 += x0 * y2;
        p10 += x1 * y0;
        p11 += x1 * y1;
        p12 += x1 * y2;
        p20 += x2 * y0;
        p21 += x2 * y1;
        p22 += x2 * y2;
      }
      lower[i][j] = p00;
      lower[i][j + 1] = p01;
      lower[i][j + 2] = p02;
      lower[i + 1][j] = p10;
      lower[i + 1][j + 1] = p11;
      lower[i + 1][j + 2] = p12;
      lower[i + 2][j] = p20;
      lower[i + 2][j + 1] = p21;
      lower[i + 2][j + 2] = p22;
    }
  }
  // Factor in place. Only the signs of the shifted pivots are needed.
  for (let i = 0; i < m; i++) {
    const li = lower[i];
    let pivot = li[i] - shift;
    for (let j = 0; j < i; j++) {
      const lj = lower[j];
      const v = (li[j] - rowDot(li, lj, j)) / lj[j];
      li[j] = v;
      pivot -= v * v;
    }
    if (!(pivot > 0)) return false;
    li[i] = Math.sqrt(pivot);
  }
  return true;
}

/**
 * Numerical rank of a matrix.
 *
 * @param AInput - Matrix (m x n)
 * @param tol - Explicit absolute tolerance on the pivots of a Gaussian elimination. Without
 *   it, the rank is the number of singular values above `max(S) * max(m, n) * eps`, as NumPy
 *   `matrix_rank` counts. A matrix with a NaN or infinite entry has no singular values, so
 *   it is eliminated after a power-of-2 scale into [2^-20, 2^400] with the tolerance 1e-10.
 * @returns Numerical rank
 */
export function rank(AInput: NativeMatrixInput<number[][]>, tol?: f64): i32 {
  const A: number[][] = nativeMatrixRows(AInput);
  const m = A.length;
  if (m === 0) return 0;
  const n = A[0].length;
  if (n === 0) return 0;
  if (tol === undefined && m >= 32 && m <= n && fullRowRank(A, m, n)) return m;
  if (tol === undefined && entryRange(A).finite) {
    return rankAndCutoff(scaledCopyForAbsoluteCutoff(A)).rank;
  }

  // Use Gaussian elimination to count pivots
  const M = tol === undefined ? scaledCopyForAbsoluteCutoff(A) : A.map((row) => row.slice());
  tol ??= 1e-10;
  let r = 0;

  for (let col = 0; col < n && r < m; col++) {
    let maxRow = r;
    let maxVal = Math.abs(M[r][col]);
    for (let row = r + 1; row < m; row++) {
      if (Math.abs(M[row][col]) > maxVal) {
        maxVal = Math.abs(M[row][col]);
        maxRow = row;
      }
    }
    if (maxVal < tol) continue;
    if (maxRow !== r) [M[r], M[maxRow]] = [M[maxRow], M[r]];

    for (let row = r + 1; row < m; row++) {
      const factor = M[row][col] / M[r][col];
      for (let j = col; j < n; j++) M[row][j] -= factor * M[r][j];
    }
    r++;
  }

  return r;
}

/**
 * Reduced row echelon form of `M`, in place. A column is a pivot column when its largest
 * entry below the current row satisfies `accept`, and at most `limit` columns are. An
 * entry of a pivot column is eliminated only when its absolute value is above `elimTol`.
 * Returns the pivot columns.
 */
function rrefPivots(
  M: number[][],
  accept: (maxVal: f64) => boolean,
  limit: i32,
  elimTol: f64
): i32[] {
  const m = M.length;
  const n = M[0].length;
  const pivotCols: i32[] = [];
  let r = 0;

  for (let col = 0; col < n && r < m; col++) {
    let maxRow = r;
    let maxVal = Math.abs(M[r][col]);
    for (let row = r + 1; row < m; row++) {
      if (Math.abs(M[row][col]) > maxVal) {
        maxVal = Math.abs(M[row][col]);
        maxRow = row;
      }
    }
    if (pivotCols.length >= limit || !accept(maxVal)) continue;
    if (maxRow !== r) [M[r], M[maxRow]] = [M[maxRow], M[r]];

    const pivot = M[r][col];
    for (let j = 0; j < n; j++) M[r][j] /= pivot;

    for (let row = 0; row < m; row++) {
      if (row !== r && Math.abs(M[row][col]) > elimTol) {
        const factor = M[row][col];
        for (let j = 0; j < n; j++) M[row][j] -= factor * M[r][j];
      }
    }

    pivotCols.push(col);
    r++;
  }

  return pivotCols;
}

/**
 * Null space basis of a matrix.
 *
 * For a matrix of finite entries, the number of basis vectors is `n - rank(A)`, with the
 * rank of {@link rank}: the elimination takes at most that many pivots, and a pivot must
 * be above the singular-value cutoff of the matrix. A matrix with a NaN or infinite entry
 * is eliminated with the absolute pivot tolerance 1e-10.
 *
 * @param AInput - Matrix (m x n)
 * @returns Array of basis vectors spanning the null space
 */
export function nullspace(AInput: NativeMatrixInput<number[][]>): number[][] {
  const A: number[][] = nativeMatrixRows(AInput);
  const m = A.length;
  if (m === 0) return [];
  const n = A[0].length;

  const scaled = scaledCopyForAbsoluteCutoff(A);
  let M = scaled.map((row) => row.slice());
  let pivotCols: i32[];
  if (n > 0 && entryRange(A).finite) {
    const { rank: r, cut } = rankAndCutoff(scaled);
    pivotCols = rrefPivots(M, (v) => v > cut, r, 0);
    if (pivotCols.length < r) {
      // Rounding left a pivot below the cutoff: take the largest nonzero pivots instead.
      M = scaled.map((row) => row.slice());
      pivotCols = rrefPivots(M, (v) => v > 0, r, 0);
    }
  } else {
    pivotCols = rrefPivots(M, (v) => !(v < 1e-10), n, 1e-15);
  }

  // Free variables
  const freeCols = [];
  for (let j = 0; j < n; j++) {
    if (!pivotCols.includes(j)) freeCols.push(j);
  }

  const basis: number[][] = [];
  for (const fc of freeCols) {
    const v = new Array(n).fill(0);
    v[fc] = 1;
    for (let i = 0; i < pivotCols.length; i++) {
      v[pivotCols[i]] = -M[i][fc];
    }
    basis.push(v);
  }

  return basis;
}

/**
 * Partial fraction decomposition residues for P(x)/Q(x).
 * Assumes Q has distinct real roots. Returns residues at roots.
 *
 * @param numerator - Numerator polynomial coefficients [a0, a1, ..., an] for a0 + a1*x + ...
 * @param denominator - Denominator polynomial coefficients
 * @returns `{ residues: number[], poles: number[] }`
 */
export function residue(
  numerator: ScientificVector,
  denominator: ScientificVector
): { residues: number[]; poles: number[] } {
  const p = vectorCoordinates('residue', numerator);
  const q = vectorCoordinates('residue', denominator);
  // Find roots of q using companion matrix eigenvalues (simple for small degree)
  // For simplicity, use Durand-Kerner for roots
  const poles = polyRoots(q);

  function evalPoly(coeffs: number[], x: f64): f64 {
    let s = 0;
    for (let i = coeffs.length - 1; i >= 0; i--) {
      s = s * x + coeffs[i];
    }
    return s;
  }

  function evalPolyDeriv(coeffs: number[], x: f64): f64 {
    let s = 0;
    for (let i = coeffs.length - 1; i >= 1; i--) {
      s = s * x + i * coeffs[i];
    }
    return s;
  }

  const residues = poles.map((pole) => evalPoly(p, pole) / evalPolyDeriv(q, pole));

  return { residues, poles };
}

/** Find real roots of a polynomial using Durand-Kerner method */
function polyRoots(coeffs: number[]): number[] {
  const n = coeffs.length - 1;
  if (n <= 0) return [];

  // Normalize
  const lc = coeffs[n];
  const c = coeffs.map((v) => v / lc);

  // Initial guesses on unit circle
  const roots: { re: f64; im: f64 }[] = [];
  const quotient = { re: 0, im: 0 };
  for (let i = 0; i < n; i++) {
    const angle = (2 * Math.PI * i) / n + 0.4;
    roots.push({ re: 0.4 * Math.cos(angle), im: 0.4 * Math.sin(angle) });
  }

  for (let iter = 0; iter < 100; iter++) {
    for (let i = 0; i < n; i++) {
      // Evaluate polynomial at roots[i]
      let pRe = c[n],
        pIm = 0;
      for (let j = n - 1; j >= 0; j--) {
        const newRe = pRe * roots[i].re - pIm * roots[i].im + c[j];
        const newIm = pRe * roots[i].im + pIm * roots[i].re;
        pRe = newRe;
        pIm = newIm;
      }

      // Product of (roots[i] - roots[j])
      let dRe = 1,
        dIm = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const diffRe = roots[i].re - roots[j].re;
        const diffIm = roots[i].im - roots[j].im;
        const newDRe = dRe * diffRe - dIm * diffIm;
        const newDIm = dRe * diffIm + dIm * diffRe;
        dRe = newDRe;
        dIm = newDIm;
      }

      // roots[i] -= p(roots[i]) / prod (the core division: |prod|² is not formed, so it
      // cannot overflow or underflow).
      if (dRe * dRe + dIm * dIm > 1e-30) {
        complexDivideParts(pRe, pIm, dRe, dIm, quotient);
        roots[i].re -= quotient.re;
        roots[i].im -= quotient.im;
      }
    }
  }

  // Return only real roots
  return roots.filter((r) => Math.abs(r.im) < 1e-8).map((r) => r.re);
}

/**
 * Chebyshev polynomial approximation of a function on [a, b].
 *
 * @param f - Function to approximate
 * @param a - Lower bound
 * @param b - Upper bound
 * @param n - Number of terms (default 10)
 * @returns Evaluation function
 */
export function chebyshevApprox(f: (x: f64) => f64, a: f64, b: f64, n: i32 = 10): (x: f64) => f64 {
  // Chebyshev nodes on [-1, 1]
  const nodes: number[] = [];
  const fVals: number[] = [];
  for (let k = 0; k < n; k++) {
    const tk = Math.cos((Math.PI * (k + 0.5)) / n);
    nodes.push(tk);
    fVals.push(f(((b - a) * tk + (a + b)) / 2));
  }

  // Chebyshev coefficients
  const coeffs: number[] = [];
  for (let j = 0; j < n; j++) {
    let c = 0;
    for (let k = 0; k < n; k++) {
      c += fVals[k] * Math.cos((Math.PI * j * (k + 0.5)) / n);
    }
    coeffs.push((2 / n) * c);
  }
  coeffs[0] /= 2;

  return (x: f64): f64 => {
    const t = (2 * x - a - b) / (b - a);
    // Clenshaw recurrence
    let b1 = 0,
      b2 = 0;
    for (let j = n - 1; j >= 1; j--) {
      const tmp = 2 * t * b1 - b2 + coeffs[j];
      b2 = b1;
      b1 = tmp;
    }
    return t * b1 - b2 + coeffs[0];
  };
}

/**
 * Pade approximant [m/n] from Taylor coefficients.
 *
 * @param coeffs - Taylor series coefficients [c0, c1, c2, ...]
 * @param m - Numerator degree
 * @param n - Denominator degree
 * @returns `{ num: number[], den: number[] }` polynomial coefficients
 */
export function padeApproximant(
  coeffs: ScientificVector,
  m: i32,
  n: i32
): { num: number[]; den: number[] } {
  // Need at least m + n + 1 coefficients
  const c = [...vectorCoordinates('padeApproximant', coeffs)];
  while (c.length < m + n + 1) c.push(0);

  // Solve for denominator coefficients b[1..n]
  // Sum_{j=1}^{n} b[j] * c[m+i-j] = -c[m+i] for i = 1..n
  if (n > 0) {
    const A: number[][] = [];
    const rhs: number[] = [];
    for (let i = 1; i <= n; i++) {
      const row: number[] = [];
      for (let j = 1; j <= n; j++) {
        const idx = m + i - j;
        row.push(idx >= 0 && idx < c.length ? c[idx] : 0);
      }
      A.push(row);
      rhs.push(-c[m + i]);
    }

    let b: number[];
    try {
      b = linsolve(A, rhs);
    } catch {
      b = new Array(n).fill(0);
    }

    const den = [1, ...b];

    // Compute numerator: a[i] = c[i] + Sum_{j=1}^{min(i,n)} b[j] * c[i-j]
    const num: number[] = [];
    for (let i = 0; i <= m; i++) {
      let s = c[i];
      for (let j = 1; j <= Math.min(i, n); j++) {
        s += b[j - 1] * (i - j >= 0 ? c[i - j] : 0);
      }
      num.push(s);
    }

    return { num, den };
  }

  return { num: c.slice(0, m + 1), den: [1] };
}

type ProgramSolution<V extends ScientificVector> = V extends VectorMatrix ? OutputMatrix : number[];

/** A positional solution has one coordinate per entry in the objective vector. */
function programSolution<V extends ScientificVector>(
  objective: V,
  x: number[]
): ProgramSolution<V> {
  return (matrixVector(objective) ? vectorResult(objective, x) : x) as ProgramSolution<V>;
}

/** Positional constraint argument of {@link quadprog}; `null` or `[]` leaves it out. */
type OptionalMatrix = NativeMatrixInput<number[][]> | null;
type OptionalVector = ScientificVector | null;

/**
 * Convex quadratic programming: minimize `½ xᵀH x + fᵀx` subject to `A x ≤ b`,
 * `Aeq x = beq` and `lb ≤ x ≤ ub`.
 *
 * - Positional form `quadprog(H, f, A, b, Aeq, beq, lb, ub, x0)` (every argument after `f` is
 *   optional): returns the solution vector in the representation of `f`, and throws when the
 *   problem has no solution.
 * - Options form `quadprog(H, f, { A, b, Aeq, beq, lb, ub, x0, algorithm })`: returns
 *   `{ x, fun, success, status, exitflag, lambda, nit }`, like the options form of `linprog`.
 *
 * The default algorithm is the dual active-set method of Goldfarb and Idnani; the
 * alternative is `'interior-point'`. A Hessian with a negative eigenvalue gives the status
 * `'nonconvex'`.
 *
 * @returns Solution vector x, preserving the objective vector representation, or a result record
 * @throws {RangeError} When the positional form has no solution (infeasible, unbounded, nonconvex).
 * @example
 * quadprog([[2, 0], [0, 2]], [-2, -5], [[1, 2]], [3]); // [0.4, 1.3]
 * quadprog([[1, 0], [0, 1]], [0, 0], { Aeq: [[1, 1]], beq: [2], ub: [0.5, null] }).x; // [0.5, 1.5]
 */
export const quadprog = /* @__PURE__ */ mathTyped('quadprog', {
  'any, any': quadprogValue,
  'any, any, Object': solveQuadprog,
  'any, any, any, any': quadprogValue,
  'any, any, any, any, any, any': quadprogValue,
  'any, any, any, any, any, any, any, any': quadprogValue,
  'any, any, any, any, any, any, any, any, any': quadprogValue,
}) as typeof quadprogValue & typeof solveQuadprog;

function quadprogValue<V extends ScientificVector>(
  H: NativeMatrixInput<number[][]>,
  objective: V,
  A: OptionalMatrix = null,
  b: OptionalVector = null,
  Aeq: OptionalMatrix = null,
  beq: OptionalVector = null,
  lb: OptionalVector | (number | null)[] = null,
  ub: OptionalVector | (number | null)[] = null,
  x0: OptionalVector = null
): ProgramSolution<V> {
  const r = solveQuadprog(H, objective, { A, b, Aeq, beq, lb, ub, x0 });
  if (!r.success) {
    throw new RangeError(
      `quadprog: no solution (${r.status}); the options form returns this status instead`
    );
  }
  return programSolution(objective, r.x);
}

/**
 * Options form of {@link linprog}: minimize c^T x subject to A_ub x <= b_ub,
 * A_eq x = b_eq, and per-variable bounds.
 */
export interface LinprogOptions {
  A_ub?: NativeMatrixInput<number[][]>;
  b_ub?: ScientificVector;
  A_eq?: NativeMatrixInput<number[][]>;
  b_eq?: ScientificVector;
  /** Per-variable [lower, upper] bounds; null = unbounded. Default: [0, null] for every variable. */
  bounds?: NativeMatrixInput<readonly (readonly [number | null, number | null])[]>;
  /**
   * `'simplex'` (default): two-phase primal tableau simplex. `'dual-simplex'`: bounded dual
   * simplex with a primal clean-up phase. `'interior-point'`: homogeneous interior-point method.
   */
  algorithm?: 'simplex' | 'dual-simplex' | 'interior-point';
  /** Add `lambda`, `slack`, `con`, `nit` and `algorithm` to the result (implied by `algorithm`). */
  fullOutput?: boolean;
}

/** Fields that {@link linprog} adds to its result with `fullOutput` or an explicit `algorithm`. */
export interface LinprogDetails {
  /**
   * Lagrange multipliers with `c + A_ubᵀ·ineqlin + A_eqᵀ·eqlin - lower + upper = 0`; all but
   * `eqlin` are non-negative (MATLAB `lambda`; SciPy `marginals` are `-ineqlin`, `-eqlin`,
   * `lower` and `-upper`).
   */
  lambda: ProgramMultipliers;
  /** Slack `b_ub - A_ub x` of each inequality. */
  slack: number[];
  /** Residual `b_eq - A_eq x` of each equality. */
  con: number[];
  /** Iterations of the solver (pivots or interior-point steps). */
  nit: number;
  /** Algorithm that ran. */
  algorithm: 'simplex' | 'dual-simplex' | 'interior-point';
}

/**
 * Result of the options form of {@link linprog}. The {@link LinprogDetails} fields are present
 * with `fullOutput` or an explicit `algorithm`.
 */
export interface LinprogResult extends Partial<LinprogDetails> {
  x: number[];
  fun: number;
  success: boolean;
  status: 'optimal' | 'infeasible' | 'unbounded' | 'iteration-limit';
}

/**
 * Linear programming: minimize c^T x subject to Ax <= b, x >= 0.
 * Simple simplex method implementation (legacy one-phase path).
 *
 * @param c - Objective coefficients (length n)
 * @param A - Constraint matrix (m x n)
 * @param b - Constraint bounds (length m, non-negative)
 * @returns Solution vector x, or null if infeasible
 */
function linprogOnePhaseLegacy(c: number[], A: number[][], b: number[]): number[] | null {
  const m = A.length;
  const n = c.length;

  // Add slack variables: [A | I] x' = b
  const tableau: number[][] = [];
  for (let i = 0; i < m; i++) {
    const row = [...A[i]];
    for (let j = 0; j < m; j++) row.push(i === j ? 1 : 0);
    row.push(b[i]);
    tableau.push(row);
  }

  // Objective row: [-c | 0 | 0] for minimization
  // In simplex, z = c^T x, row is: -c_1, ..., -c_n, 0, ..., 0, 0
  // We look for the most negative entry to enter basis (maximization of z)
  // For minimization of c^T x, we negate: max -c^T x, so row is: c_1, ..., c_n, 0, ..., 0
  const objRow = [...c];
  for (let j = 0; j < m; j++) objRow.push(0);
  objRow.push(0);
  tableau.push(objRow);

  const totalVars = n + m;

  // Simplex iterations
  for (let iter = 0; iter < 1000; iter++) {
    // Find entering variable (most negative in objective row)
    let pivotCol = -1;
    let minVal = -1e-10;
    for (let j = 0; j < totalVars; j++) {
      if (tableau[m][j] < minVal) {
        minVal = tableau[m][j];
        pivotCol = j;
      }
    }
    if (pivotCol === -1) break; // optimal

    // Find leaving variable (minimum ratio test)
    let pivotRow = -1;
    let minRatio = Infinity;
    for (let i = 0; i < m; i++) {
      if (tableau[i][pivotCol] > 1e-10) {
        const ratio = tableau[i][totalVars] / tableau[i][pivotCol];
        if (ratio < minRatio) {
          minRatio = ratio;
          pivotRow = i;
        }
      }
    }
    if (pivotRow === -1) return null; // unbounded

    // Pivot
    const pivotVal = tableau[pivotRow][pivotCol];
    for (let j = 0; j <= totalVars; j++) tableau[pivotRow][j] /= pivotVal;

    for (let i = 0; i <= m; i++) {
      if (i === pivotRow) continue;
      const factor = tableau[i][pivotCol];
      for (let j = 0; j <= totalVars; j++) {
        tableau[i][j] -= factor * tableau[pivotRow][j];
      }
    }
  }

  // Extract solution: each constraint row provides exactly one basic variable.
  const x = new Array(n).fill(0);
  const usedRows = new Array(m).fill(false);
  for (let j = 0; j < n; j++) {
    let basicRow = -1;
    let isBasic = true;
    for (let i = 0; i <= m; i++) {
      if (Math.abs(tableau[i][j] - 1) < 1e-10) {
        if (basicRow !== -1) {
          isBasic = false;
          break;
        }
        basicRow = i;
      } else if (Math.abs(tableau[i][j]) > 1e-10) {
        isBasic = false;
        break;
      }
    }
    // basic only if its unit column sits in a constraint row not already claimed
    if (isBasic && basicRow !== -1 && basicRow < m && !usedRows[basicRow]) {
      x[j] = tableau[basicRow][totalVars];
      usedRows[basicRow] = true;
    }
  }

  return x;
}

const LINPROG_TOL = 1e-9;

/** How an original variable j maps onto the working (>=0) columns of the two-phase tableau. */
type LinprogVarExpansion =
  { kind: 'shift'; col: number; shift: number } | { kind: 'split'; colPos: number; colNeg: number };

interface LinprogRawResult {
  xWork: number[];
  status: 'optimal' | 'infeasible' | 'unbounded';
  /** Simplex multipliers of the rows, `∂fun/∂beq` (only for `'optimal'`). */
  rowDual?: number[];
  /** Reduced costs of the working columns (only for `'optimal'`). */
  reducedCost?: number[];
  /** Pivots of both phases. */
  pivots?: number;
}

/**
 * Core two-phase primal simplex over an equality-form system `Aeq x = beq`
 * (x >= 0). `hasSlack[i]`/`slackCol[i]` identify rows that already carry a
 * natural +1 slack column (built by the caller for `<=` rows); all other
 * rows get an artificial variable for Phase 1.
 */
function linprogSolveTwoPhase(
  costWork: number[],
  Aeq: number[][],
  beq: number[],
  hasSlack: boolean[],
  slackCol: number[]
): LinprogRawResult {
  const m = Aeq.length;
  const nw = costWork.length;

  if (m === 0) {
    for (let j = 0; j < nw; j++) {
      if (costWork[j] < -LINPROG_TOL) return { xWork: [], status: 'unbounded' };
    }
    return {
      xWork: new Array(nw).fill(0),
      status: 'optimal',
      rowDual: [],
      reducedCost: costWork.slice(),
      pivots: 0,
    };
  }

  // Copy rows, flipping sign where the RHS is negative (so every row has b >= 0).
  const rows: number[][] = [];
  const rhs: number[] = [];
  const flipped: boolean[] = [];
  for (let i = 0; i < m; i++) {
    let row = [...Aeq[i]];
    let b = beq[i];
    let f = false;
    if (b < 0) {
      row = row.map((v) => -v);
      b = -b;
      f = true;
    }
    rows.push(row);
    rhs.push(b);
    flipped.push(f);
  }

  // Assign an initial basis: the row's natural slack if it's already +1, else a fresh artificial.
  const basis: number[] = new Array(m).fill(-1);
  const artificialCols: number[] = [];
  let nextCol = nw;
  for (let i = 0; i < m; i++) {
    if (hasSlack[i] && !flipped[i]) {
      basis[i] = slackCol[i];
    } else {
      const col = nextCol++;
      artificialCols.push(col);
      basis[i] = col;
    }
  }
  const startBasis = basis.slice();
  let pivots = 0;
  const totalCols = nextCol;
  const isArtificial = new Array(totalCols).fill(false);
  for (const col of artificialCols) isArtificial[col] = true;

  const width = totalCols + 1; // + RHS column
  const tableau: number[][] = [];
  for (let i = 0; i < m; i++) {
    const row = new Array(width).fill(0);
    for (let j = 0; j < nw; j++) row[j] = rows[i][j];
    if (isArtificial[basis[i]]) row[basis[i]] = 1;
    row[totalCols] = rhs[i];
    tableau.push(row);
  }

  const pivot = (pr: number, pc: number, objRow: number[]): void => {
    pivots++;
    const pivotVal = tableau[pr][pc];
    for (let j = 0; j < width; j++) tableau[pr][j] /= pivotVal;
    for (let i = 0; i < tableau.length; i++) {
      if (i === pr) continue;
      const factor = tableau[i][pc];
      if (factor === 0) continue;
      for (let j = 0; j < width; j++) tableau[i][j] -= factor * tableau[pr][j];
    }
    const factor = objRow[pc];
    if (factor !== 0) {
      for (let j = 0; j < width; j++) objRow[j] -= factor * tableau[pr][j];
    }
  };

  const buildObjRow = (costFull: number[]): number[] => {
    const row = new Array(width).fill(0);
    for (let j = 0; j < totalCols; j++) row[j] = costFull[j];
    for (let i = 0; i < tableau.length; i++) {
      const cb = costFull[basis[i]];
      if (cb === 0) continue;
      for (let j = 0; j < width; j++) row[j] -= cb * tableau[i][j];
    }
    return row;
  };

  const runSimplex = (
    objRow: number[],
    excluded: boolean[],
    maxIter = 2000
  ): 'optimal' | 'unbounded' => {
    for (let iter = 0; iter < maxIter; iter++) {
      let pivotCol = -1;
      let minVal = -LINPROG_TOL;
      for (let j = 0; j < totalCols; j++) {
        if (excluded[j]) continue;
        if (objRow[j] < minVal) {
          minVal = objRow[j];
          pivotCol = j;
        }
      }
      if (pivotCol === -1) return 'optimal';

      let pivotRow = -1;
      let minRatio = Infinity;
      for (let i = 0; i < tableau.length; i++) {
        if (tableau[i][pivotCol] > LINPROG_TOL) {
          const ratio = tableau[i][totalCols] / tableau[i][pivotCol];
          if (ratio < minRatio - 1e-12) {
            minRatio = ratio;
            pivotRow = i;
          }
        }
      }
      if (pivotRow === -1) return 'unbounded';

      basis[pivotRow] = pivotCol;
      pivot(pivotRow, pivotCol, objRow);
    }
    return 'optimal';
  };

  // Phase 1: drive the artificial variables to zero.
  const noExclusions = new Array(totalCols).fill(false);
  const cost1 = new Array(totalCols).fill(0);
  for (const col of artificialCols) cost1[col] = 1;
  const objRow1 = buildObjRow(cost1);
  const phase1Status = runSimplex(objRow1, noExclusions);
  if (phase1Status === 'unbounded') return { xWork: [], status: 'infeasible' };

  let phase1Obj = 0;
  for (let i = 0; i < tableau.length; i++) phase1Obj += cost1[basis[i]] * tableau[i][totalCols];
  if (phase1Obj > 1e-7) return { xWork: [], status: 'infeasible' };

  // Pivot out any artificial that is still (degenerately) basic at zero; drop redundant rows.
  let i = 0;
  while (i < tableau.length) {
    if (!isArtificial[basis[i]]) {
      i++;
      continue;
    }
    let pc = -1;
    for (let j = 0; j < nw; j++) {
      if (Math.abs(tableau[i][j]) > 1e-8) {
        pc = j;
        break;
      }
    }
    if (pc === -1) {
      tableau.splice(i, 1);
      basis.splice(i, 1);
      continue; // row was redundant (0 = 0); don't advance, next row shifted into place
    }
    basis[i] = pc;
    pivot(i, pc, new Array(width).fill(0)); // scratch objRow — rebuilt fresh for phase 2
    i++;
  }

  // Phase 2: optimize the real objective, locking artificial columns out.
  const costFull2 = new Array(totalCols).fill(0);
  for (let j = 0; j < nw; j++) costFull2[j] = costWork[j];
  const objRow2 = buildObjRow(costFull2);
  const excludeArtificial = isArtificial.slice();
  const phase2Status = runSimplex(objRow2, excludeArtificial);
  if (phase2Status === 'unbounded') return { xWork: [], status: 'unbounded' };

  const xWork = new Array(nw).fill(0);
  for (let r = 0; r < tableau.length; r++) {
    if (basis[r] < nw) xWork[basis[r]] = Math.max(0, tableau[r][totalCols]);
  }
  // The start basis was the identity, so its final reduced costs are the negated multipliers.
  const rowDual = startBasis.map((col, i) => (flipped[i] ? 1 : -1) * objRow2[col] + 0);
  return { xWork, status: 'optimal', rowDual, reducedCost: objRow2.slice(0, nw), pivots };
}

/**
 * Options-form linear programming: minimize c^T x subject to `A_ub x <= b_ub`,
 * `A_eq x = b_eq`, and per-variable bounds (default `[0, null]` = x >= 0).
 * Uses a two-phase simplex (artificial variables in Phase 1) so it can start
 * from equality constraints and negative-RHS/`>=`-style rows directly.
 */
function linprogTwoPhase(
  c: number[],
  opts: LinprogOptions
): { result: LinprogResult; lambda: ProgramMultipliers | null; nit: number } {
  const n = c.length;
  const boundsResolved: [number | null, number | null][] = [];
  const bounds = matrixVector(opts.bounds) ? matrixRows('linprog', opts.bounds) : opts.bounds;
  for (let j = 0; j < n; j++) {
    const [low, high] = bounds?.[j] ?? [0, null];
    if ((low !== null && typeof low !== 'number') || (high !== null && typeof high !== 'number')) {
      throw new TypeError('linprog: bounds must be pairs of numbers or null');
    }
    boundsResolved.push([low, high]);
  }

  // Pass 1: assign working columns for each original variable (shift for a
  // finite lower bound, split into (+)/(-) parts for a free/-Infinity lower bound).
  let col = 0;
  const expansions: LinprogVarExpansion[] = [];
  for (let j = 0; j < n; j++) {
    const low = boundsResolved[j][0];
    if (low === null) {
      const colPos = col++;
      const colNeg = col++;
      expansions.push({ kind: 'split', colPos, colNeg });
    } else {
      const c0 = col++;
      expansions.push({ kind: 'shift', col: c0, shift: low });
    }
  }
  const nx = col;

  const expandRow = (row: number[]): number[] => {
    const out = new Array(nx).fill(0);
    for (let j = 0; j < n; j++) {
      const coeff = row[j] ?? 0;
      if (coeff === 0) continue;
      const e = expansions[j];
      if (e.kind === 'shift') out[e.col] += coeff;
      else {
        out[e.colPos] += coeff;
        out[e.colNeg] -= coeff;
      }
    }
    return out;
  };
  const shiftedRhs = (row: number[], rhsVal: number): number => {
    let r = rhsVal;
    for (let j = 0; j < n; j++) {
      const e = expansions[j];
      if (e.kind === 'shift' && e.shift !== 0) r -= (row[j] ?? 0) * e.shift;
    }
    return r;
  };

  let constant = 0;
  const cWork = new Array(nx).fill(0);
  for (let j = 0; j < n; j++) {
    const e = expansions[j];
    if (e.kind === 'shift') {
      cWork[e.col] = c[j];
      constant += c[j] * e.shift;
    } else {
      cWork[e.colPos] = c[j];
      cWork[e.colNeg] = -c[j];
    }
  }

  // `<=` rows: caller-provided A_ub/b_ub, plus one extra row per finite upper bound.
  const ubRows: number[][] = [];
  const ubRhs: number[] = [];
  const A_ub = nativeMatrixRows(opts.A_ub ?? []);
  const b_ub = vectorCoordinates('linprog', opts.b_ub ?? []);
  for (let i = 0; i < A_ub.length; i++) {
    ubRows.push(expandRow(A_ub[i]));
    ubRhs.push(shiftedRhs(A_ub[i], b_ub[i]));
  }
  for (let j = 0; j < n; j++) {
    const high = boundsResolved[j][1];
    if (high === null) continue;
    const e = expansions[j];
    const row = new Array(nx).fill(0);
    let rhsVal: number;
    if (e.kind === 'shift') {
      row[e.col] = 1;
      rhsVal = high - e.shift;
    } else {
      row[e.colPos] = 1;
      row[e.colNeg] = -1;
      rhsVal = high;
    }
    ubRows.push(row);
    ubRhs.push(rhsVal);
  }

  const A_eq = nativeMatrixRows(opts.A_eq ?? []);
  const b_eq = vectorCoordinates('linprog', opts.b_eq ?? []);
  const eqRows: number[][] = [];
  const eqRhs: number[] = [];
  for (let i = 0; i < A_eq.length; i++) {
    eqRows.push(expandRow(A_eq[i]));
    eqRhs.push(shiftedRhs(A_eq[i], b_eq[i]));
  }

  const mUb = ubRows.length;
  const mEq = eqRows.length;
  const nw = nx + mUb;

  const Aeq: number[][] = [];
  const beq: number[] = [];
  const hasSlack: boolean[] = [];
  const slackCol: number[] = [];
  for (let i = 0; i < mUb; i++) {
    const row = new Array(nw).fill(0);
    for (let j = 0; j < nx; j++) row[j] = ubRows[i][j];
    row[nx + i] = 1;
    Aeq.push(row);
    beq.push(ubRhs[i]);
    hasSlack.push(true);
    slackCol.push(nx + i);
  }
  for (let i = 0; i < mEq; i++) {
    const row = new Array(nw).fill(0);
    for (let j = 0; j < nx; j++) row[j] = eqRows[i][j];
    Aeq.push(row);
    beq.push(eqRhs[i]);
    hasSlack.push(false);
    slackCol.push(-1);
  }

  const costWorkFull = new Array(nw).fill(0);
  for (let j = 0; j < nx; j++) costWorkFull[j] = cWork[j];

  const raw = linprogSolveTwoPhase(costWorkFull, Aeq, beq, hasSlack, slackCol);
  if (raw.status !== 'optimal') {
    return {
      result: { x: new Array(n).fill(NaN), fun: NaN, success: false, status: raw.status },
      lambda: null,
      nit: raw.pivots ?? 0,
    };
  }

  const x = new Array(n).fill(0);
  for (let j = 0; j < n; j++) {
    const e = expansions[j];
    x[j] =
      e.kind === 'shift' ? raw.xWork[e.col] + e.shift : raw.xWork[e.colPos] - raw.xWork[e.colNeg];
  }
  let fun = constant;
  for (let j = 0; j < nx; j++) fun += cWork[j] * raw.xWork[j];

  const rowDual = raw.rowDual!;
  const upper = new Array<number>(n).fill(0);
  let row = A_ub.length;
  for (let j = 0; j < n; j++) if (boundsResolved[j][1] !== null) upper[j] = -rowDual[row++] + 0;
  const lambda: ProgramMultipliers = {
    ineqlin: rowDual.slice(0, A_ub.length).map((v) => -v + 0),
    eqlin: rowDual.slice(mUb).map((v) => -v + 0),
    lower: expansions.map((e) => (e.kind === 'shift' ? raw.reducedCost![e.col] : 0)),
    upper,
  };
  return { result: { x, fun, success: true, status: 'optimal' }, lambda, nit: raw.pivots! };
}

/** The bounded dual simplex or the interior-point method on the options form of {@link linprog}. */
function linprogAlternative(
  c: number[],
  opts: LinprogOptions,
  algorithm: 'dual-simplex' | 'interior-point'
): { result: LinprogResult; lambda: ProgramMultipliers | null; nit: number } {
  const n = c.length;
  const pairs = matrixVector(opts.bounds) ? matrixRows('linprog', opts.bounds) : opts.bounds;
  const cons = readLinearConstraints('linprog', n, {
    A: opts.A_ub,
    b: opts.b_ub,
    Aeq: opts.A_eq,
    beq: opts.b_eq,
    lb: c.map((_, j) => (pairs?.[j] ? (pairs[j][0] as number | null) : 0)),
    ub: c.map((_, j) => (pairs?.[j] ? (pairs[j][1] as number | null) : null)),
  });
  if (algorithm === 'interior-point') {
    const r = interiorPointQp(null, c, cons, {});
    const status = r.status === 'nonconvex' ? 'iteration-limit' : r.status;
    const success = status === 'optimal';
    return {
      result: { x: r.x, fun: success ? r.fun : NaN, success, status },
      lambda: success ? r.lambda : null,
      nit: r.iterations,
    };
  }
  const s = new BoundedSimplex({
    c,
    A: [...cons.A, ...cons.Aeq],
    rowLo: [...cons.A.map(() => -Infinity), ...cons.beq],
    rowHi: [...cons.b, ...cons.beq],
    lb: cons.lb,
    ub: cons.ub,
  }).solve();
  const success = s.status === 'optimal';
  const lambda: ProgramMultipliers = {
    ineqlin: s.rowDual.slice(0, cons.A.length).map((v) => -v + 0),
    eqlin: s.rowDual.slice(cons.A.length).map((v) => -v + 0),
    lower: s.reducedCost.map((v, j) => (cons.lb[j] === cons.ub[j] || v > 0 ? Math.max(0, v) : 0)),
    upper: s.reducedCost.map((v) => (v < 0 ? -v : 0)),
  };
  return {
    result: { x: s.x, fun: s.fun, success, status: s.status },
    lambda: success ? lambda : null,
    nit: s.iterations,
  };
}

/**
 * Linear programming: minimize c^T x.
 *
 * Two overloads:
 * - Legacy positional form `linprog(c, A_ub, b_ub)` — subject to `A_ub x <= b_ub`,
 *   `x >= 0`; returns the solution vector `x` (or `null` if unbounded).
 * - Options form `linprog(c, { A_ub, b_ub, A_eq, b_eq, bounds })` — a two-phase
 *   simplex supporting equality constraints, variable bounds, and negative-RHS
 *   rows; returns `{ x, fun, success, status }`. The option `algorithm` selects
 *   `'dual-simplex'` or `'interior-point'`; `fullOutput: true` (or an explicit
 *   `algorithm`) adds {@link LinprogDetails}: `lambda`, `slack`, `con`, `nit`.
 *   An unknown option key is an error.
 *
 * @example
 * linprog([-1, -2], { A_ub: [[1, 1]], b_ub: [4], bounds: [[0, null], [0, 3]], fullOutput: true })
 *   .lambda; // { ineqlin: [1], eqlin: [], lower: [0, 0], upper: [0, 1] }
 */
export const linprog = /* @__PURE__ */ mathTyped('linprog', {
  'any, any, any': linprogPositional,
  'any, Object': linprogOptions,
}) as typeof linprogPositional & typeof linprogOptions;

function linprogPositional<V extends ScientificVector>(
  objective: V,
  constraints: NativeMatrixInput<number[][]>,
  rhs: ScientificVector
): ProgramSolution<V> | null {
  const x = linprogOnePhaseLegacy(
    vectorCoordinates('linprog', objective),
    nativeMatrixRows(constraints),
    vectorCoordinates('linprog', rhs)
  );
  return x === null ? null : programSolution(objective, x);
}

const LINPROG_ALLOWED = new Set([
  'A_ub',
  'b_ub',
  'A_eq',
  'b_eq',
  'bounds',
  'algorithm',
  'fullOutput',
]);

function linprogOptions(objective: ScientificVector, opts: LinprogOptions): LinprogResult {
  assertKnownOptions('linprog', opts, LINPROG_ALLOWED);
  const c = vectorCoordinates('linprog', objective);
  const algorithm = opts.algorithm ?? 'simplex';
  if (algorithm !== 'simplex' && algorithm !== 'dual-simplex' && algorithm !== 'interior-point') {
    throw new TypeError(`linprog: unknown algorithm "${String(algorithm)}"`);
  }
  const { result, lambda, nit } =
    algorithm === 'simplex' ? linprogTwoPhase(c, opts) : linprogAlternative(c, opts, algorithm);
  if (!(opts.fullOutput ?? opts.algorithm !== undefined)) return result;
  const gap = (M: LinprogOptions['A_ub'], rhs: LinprogOptions['b_ub']): number[] => {
    const v = vectorCoordinates('linprog', rhs ?? []);
    return nativeMatrixRows(M ?? []).map((row, i) =>
      row.reduce((s, a, j) => s - a * result.x[j], v[i])
    );
  };
  const nans = (k: number): number[] => new Array<number>(k).fill(NaN);
  const slack = gap(opts.A_ub, opts.b_ub);
  const con = gap(opts.A_eq, opts.b_eq);
  return {
    ...result,
    lambda: lambda ?? {
      ineqlin: nans(slack.length),
      eqlin: nans(con.length),
      lower: nans(c.length),
      upper: nans(c.length),
    },
    slack,
    con,
    nit,
    algorithm,
  };
}

/** Solution returned by {@link solvePDE} when any input carries physical Units. */
export interface UnitPDESolution {
  /** Spatial grid points `[0, ..., L]`, carrying `L`'s Unit when supplied. */
  x: NumericOrUnit[];
  /** Field values at final time `T`, carrying `bc`'s Unit when supplied. */
  u: NumericOrUnit[];
}

/**
 * Simple 1D PDE solver using finite differences (heat equation).
 *
 * Solves `u_t = α u_xx` on `[0, L]` with the forward-time central-space (explicit Euler)
 * scheme. That scheme is stable if and only if the mesh Fourier number
 * `r = α Δt / Δx²` lies in `[0, 0.5]`. There is no second spatial dimension and no
 * other time scheme on this entry point, so the 2-D sum-of-`r` bound and implicit
 * (Crank–Nicolson / BDF) limits do not apply — use {@link solveParabolicPDE} for an
 * implicit method of lines.
 *
 * Accepts plain numbers or physically consistent Units: when `L` has length unit `xUnit`
 * and `T` has time unit `tUnit`, `alpha` must have dimension `xUnit² / tUnit` so the
 * mesh Fourier number `r` is dimensionless.
 *
 * `{ allowUnstable: true }` is an explicit opt-out for callers who want the legacy
 * integrator anyway (a demonstration of the instability, not a solution of the PDE).
 * It does not bypass non-finite `r` or a malformed boundary object. The default
 * throws `RangeError` so a CFL violation cannot come back as a finite wrong field.
 *
 * @param pde - `{ alpha: diffusion coefficient }` (`α`; negative `α` makes `r < 0`, which is unstable)
 * @param domain - `{ L: domain length, nx: spatial points, nt: time steps, T: final time }`
 * @param bc - `{ left, right }` finite Dirichlet values and `initial(x)`
 * @param options - `{ allowUnstable?: boolean }` — default false
 * @returns `{ x, u }` solution at final time (carrying `L` and `bc` Units when supplied)
 */
export function solvePDE(
  pde: { alpha: f64 },
  domain: { L: f64; nx: i32; nt: i32; T: f64 },
  bc: { left: f64; right: f64; initial: (x: f64) => f64 },
  options?: { allowUnstable?: boolean }
): { x: number[]; u: number[] };
export function solvePDE(
  pde: { alpha: NumericOrUnit },
  domain: { L: NumericOrUnit; nx: i32; nt: i32; T: NumericOrUnit },
  bc: {
    left: NumericOrUnit;
    right: NumericOrUnit;
    initial:
      | ((x: f64) => NumericOrUnit)
      | ((x: UnitInstance) => NumericOrUnit)
      | ((x: NumericOrUnit) => NumericOrUnit);
  },
  options?: { allowUnstable?: boolean }
): { x: number[]; u: number[] } | UnitPDESolution;
export function solvePDE(
  pde: { alpha: NumericOrUnit },
  domain: { L: NumericOrUnit; nx: i32; nt: i32; T: NumericOrUnit },
  bc: {
    left: NumericOrUnit;
    right: NumericOrUnit;
    initial: (x: never) => unknown;
  },
  options?: { allowUnstable?: boolean }
): { x: number[]; u: number[] } | UnitPDESolution {
  if (typeof bc?.initial !== 'function') {
    throw new TypeError(
      'solvePDE: bc must be { left: number, right: number, initial: (x: number) => number } with finite left and right'
    );
  }
  const bcHasUnits = isUnitValue(bc.left) || isUnitValue(bc.right);
  let leftNum: number;
  let rightNum: number;
  let uUnit: UnitInstance | null;
  if (bcHasUnits) {
    const norm = normalizeLimits('solvePDE', bc.left, bc.right);
    leftNum = norm.aNum;
    rightNum = norm.bNum;
    uUnit = norm.xUnit;
  } else {
    if (
      typeof bc.left !== 'number' ||
      typeof bc.right !== 'number' ||
      !Number.isFinite(bc.left) ||
      !Number.isFinite(bc.right)
    ) {
      throw new TypeError(
        'solvePDE: bc must be { left: number, right: number, initial: (x: number) => number } with finite left and right'
      );
    }
    leftNum = bc.left;
    rightNum = bc.right;
    uUnit = null;
  }

  const { value: L, unit: xUnit } = normalizeScalarUnit('solvePDE', domain.L, 'L');
  const { value: T, unit: tUnit } = normalizeScalarUnit('solvePDE', domain.T, 'T');
  const { nx, nt } = domain;

  let alpha: number;
  if (xUnit === null && tUnit === null && typeof pde.alpha === 'number') {
    alpha = pde.alpha;
  } else {
    const alphaScale = derivedUnitScale(xUnit, tUnit, 1, 2);
    alpha = convertToUnitScale('solvePDE', pde.alpha, alphaScale, 'alpha');
  }

  const dx = L / (nx - 1);
  const dt = T / nt;
  const r = (alpha * dt) / (dx * dx);

  if (!Number.isFinite(r)) {
    throw new RangeError(
      `solvePDE: explicit Euler CFL number r=${String(r)} is not finite (check alpha, L, nx, nt, T); stable band is [0, 0.5]`
    );
  }
  if ((r < 0 || r > 0.5) && !options?.allowUnstable) {
    throw new RangeError(
      `solvePDE: explicit Euler heat step violates CFL stability (r=${r} outside [0, 0.5]); use smaller Δt, coarser nx, or pass { allowUnstable: true }`
    );
  }

  const x: number[] = [];
  let u: number[] = [];

  for (let i = 0; i < nx; i++) {
    x[i] = i * dx;
    const rawU = bc.initial((xUnit !== null ? new Unit(x[i], xUnit) : x[i]) as never);
    if (uUnit !== null) {
      u[i] = convertToUnitScale('solvePDE', rawU, uUnit, 'bc.initial');
    } else if (isUnitValue(rawU)) {
      throw new TypeError(
        'solvePDE: bc.initial returned a Unit but bc.left/bc.right are plain numbers'
      );
    } else if (typeof rawU !== 'number') {
      throw new TypeError('solvePDE: bc.initial must return a number');
    } else {
      u[i] = rawU;
    }
  }

  // Explicit forward Euler
  for (let step = 0; step < nt; step++) {
    const uNew = u.slice();
    uNew[0] = leftNum;
    uNew[nx - 1] = rightNum;
    for (let i = 1; i < nx - 1; i++) {
      uNew[i] = u[i] + r * (u[i + 1] - 2 * u[i] + u[i - 1]);
    }
    u = uNew;
  }

  if (xUnit === null && uUnit === null) {
    return { x, u };
  }
  return {
    x: xUnit !== null ? x.map((v) => wrapUnit(v, xUnit)) : x,
    u: uUnit !== null ? u.map((v) => wrapUnit(v, uUnit)) : u,
  };
}
