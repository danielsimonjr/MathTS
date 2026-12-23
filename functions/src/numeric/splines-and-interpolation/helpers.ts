/**
 * Shared internal helpers for interpolation, splines, and piecewise polynomials.
 *
 * Provides input validation, vector/matrix coercion, binary search, PCHIP slopes,
 * tridiagonal/cyclic/pentadiagonal linear solvers, Householder QR least squares,
 * one-sided Jacobi SVD (for AAA), and Aberth-Ehrlich polynomial root finding.
 *
 * @packageDocumentation
 */

import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { solvePivoted } from '../matrix-numerics/solve-pivoted.js';

/** Accepted 1-D numeric vector inputs (plain arrays, typed arrays, or MathTS matrices). */
export type SplineVectorInput = readonly number[] | Float64Array | ScientificVector;

/** Check whether an unknown value is an array or `Float64Array` sequence. */
export function isNumericSequence(v: unknown): boolean {
  return Array.isArray(v) || v instanceof Float64Array;
}

/** Check whether an unknown value is an array of arrays (judged by its first entry). */
export function isNestedSequence(v: unknown): boolean {
  return Array.isArray(v) && isNumericSequence(v[0]);
}

/**
 * Coerce a 1-D vector input (array, typed array, or 1-D/row/column Matrix) to a plain `number[]`.
 *
 * @param fnName - Function name for error messages
 * @param input - Input vector
 * @param label - Parameter label for error messages
 * @returns Plain array of numbers
 * @throws TypeError when input is not a numeric vector
 */
export function toNumericArray(fnName: string, input: unknown, label = 'input'): number[] {
  if (Array.isArray(input)) {
    const out = new Array<number>(input.length);
    for (let i = 0; i < input.length; i++) {
      const v: unknown = input[i];
      if (typeof v !== 'number') {
        throw new TypeError(`${fnName}: ${label}[${i}] must be a number`);
      }
      out[i] = v;
    }
    return out;
  }
  if (
    input instanceof Float64Array ||
    input instanceof Float32Array ||
    input instanceof Int32Array
  ) {
    return Array.from(input);
  }
  if (input !== null && typeof input === 'object' && 'toArray' in input) {
    return vectorCoordinates(fnName, input as ScientificVector);
  }
  throw new TypeError(`${fnName}: expected a numeric vector for ${label}`);
}

/**
 * Coerce a 2-D numeric array or Matrix into `number[][]`.
 *
 * @param fnName - Function name for error messages
 * @param input - 2-D array or Matrix
 * @param label - Parameter label for error messages
 * @returns Plain 2-D array of numbers
 * @throws TypeError when input is not a 2-D numeric array
 */
export function toNumericMatrix(fnName: string, input: unknown, label = 'matrix'): number[][] {
  let raw: unknown = input;
  if (
    raw !== null &&
    typeof raw === 'object' &&
    'toArray' in raw &&
    typeof raw.toArray === 'function'
  ) {
    raw = (raw as { toArray: () => unknown }).toArray();
  }
  if (!Array.isArray(raw)) {
    throw new TypeError(`${fnName}: expected a 2-D numeric array for ${label}`);
  }
  const rows: number[][] = new Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    const r: unknown = raw[i];
    if (!Array.isArray(r) && !(r instanceof Float64Array)) {
      throw new TypeError(`${fnName}: ${label}[${i}] must be a numeric array`);
    }
    const arr = Array.from(r as ArrayLike<unknown>);
    const numRow = new Array<number>(arr.length);
    for (let j = 0; j < arr.length; j++) {
      if (typeof arr[j] !== 'number') {
        throw new TypeError(`${fnName}: ${label}[${i}][${j}] must be a number`);
      }
      numRow[j] = arr[j] as number;
    }
    rows[i] = numRow;
  }
  return rows;
}

/**
 * Assert that a scalar argument is a finite number.
 *
 * @param fnName - Caller name
 * @param val - Value to check
 * @param label - Parameter name
 * @returns The validated finite number
 */
export function assertFiniteScalar(fnName: string, val: unknown, label = 'value'): number {
  if (typeof val !== 'number') {
    throw new TypeError(`${fnName}: ${label} must be a number`);
  }
  if (!Number.isFinite(val)) {
    throw new RangeError(`${fnName}: ${label} must be finite`);
  }
  return val;
}

/**
 * Assert that all elements of an array are finite numbers.
 *
 * @param fnName - Caller name
 * @param arr - Array to check
 * @param label - Parameter label
 */
export function assertFiniteArray(fnName: string, arr: readonly number[], label = 'input'): void {
  for (let i = 0; i < arr.length; i++) {
    if (!Number.isFinite(arr[i])) {
      throw new RangeError(`${fnName}: ${label} must contain only finite numbers`);
    }
  }
}

/**
 * Assert that `xs` is strictly increasing with at least `minLen` finite entries.
 *
 * @param fnName - Caller name
 * @param xs - Coordinate vector
 * @param minLen - Minimum required length
 * @param label - Parameter label
 */
export function assertStrictIncreasing(
  fnName: string,
  xs: readonly number[],
  minLen = 2,
  label = 'x'
): void {
  if (xs.length < minLen) {
    throw new RangeError(`${fnName}: ${label} requires at least ${minLen} elements`);
  }
  assertFiniteArray(fnName, xs, label);
  for (let i = 1; i < xs.length; i++) {
    if (!(xs[i] > xs[i - 1])) {
      throw new RangeError(`${fnName}: ${label} must be strictly increasing`);
    }
  }
}

/**
 * Assert that `xs` is non-decreasing with at least `minLen` finite entries.
 *
 * @param fnName - Caller name
 * @param xs - Sequence to validate
 * @param minLen - Minimum required length
 * @param label - Parameter label
 */
export function assertNonDecreasing(
  fnName: string,
  xs: readonly number[],
  minLen = 1,
  label = 't'
): void {
  if (xs.length < minLen) {
    throw new RangeError(`${fnName}: ${label} requires at least ${minLen} elements`);
  }
  assertFiniteArray(fnName, xs, label);
  for (let i = 1; i < xs.length; i++) {
    if (!(xs[i] >= xs[i - 1])) {
      throw new RangeError(`${fnName}: ${label} must be non-decreasing`);
    }
  }
}

/**
 * Binary search returning the number of elements in sorted `arr` that are `<= val`.
 *
 * @param arr - Non-decreasing array
 * @param val - Query value
 * @returns Count of elements `<= val` (in `[0, arr.length]`)
 */
export function searchSortedRight(arr: readonly number[], val: number): number {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid] <= val) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Find the interval index `i` in `[0, xs.length - 2]` such that `xs[i] <= q < xs[i + 1]`
 * (for ascending `xs`), clamping out-of-range queries to `0` or `xs.length - 2`.
 * Supports strictly decreasing `xs` as well.
 * Returns `-1` when `q` is `NaN`.
 *
 * @param xs - Strictly monotonic breakpoints (length >= 2)
 * @param q - Query coordinate
 * @returns Interval index in `[0, xs.length - 2]`, or `-1` if `q` is NaN
 */
export function bracketSegment(xs: readonly number[], q: number): number {
  if (Number.isNaN(q)) return -1;
  const last = xs.length - 1;
  const ascending = xs[last] > xs[0];
  if (ascending) {
    if (q <= xs[0]) return 0;
    if (q >= xs[last]) return last - 1;
    let lo = 0;
    let hi = last;
    while (hi - lo > 1) {
      const mid = (lo + hi) >>> 1;
      if (xs[mid] <= q) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  // Strictly decreasing breakpoints
  if (q >= xs[0]) return 0;
  if (q <= xs[last]) return last - 1;
  let lo = 0;
  let hi = last;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (xs[mid] >= q) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * Compute the SciPy / MATLAB Fritsch-Carlson three-point one-sided endpoint derivative.
 *
 * @param h0 - First interval width (adjacent to endpoint)
 * @param h1 - Second interval width
 * @param d0 - Secant slope on first interval
 * @param d1 - Secant slope on second interval
 * @returns Shape-preserving endpoint derivative
 */
export function pchipOneSidedEndSlope(h0: number, h1: number, d0: number, d1: number): number {
  let d = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
  if (Math.sign(d) !== Math.sign(d0)) {
    d = 0;
  } else if (Math.sign(d0) !== Math.sign(d1) && Math.abs(d) > 3 * Math.abs(d0)) {
    d = 3 * d0;
  }
  return d;
}

/**
 * Compute Fritsch-Carlson PCHIP derivative slopes at all knots `xs`, matching
 * SciPy `PchipInterpolator` and MATLAB `pchip` to machine precision.
 *
 * @param xs - Strictly increasing x-coordinates (length >= 2)
 * @param ys - Corresponding y-values (same length as `xs`)
 * @returns Array of slopes `m` of length `xs.length`
 */
export function computePchipSlopes(xs: readonly number[], ys: readonly number[]): number[] {
  const n = xs.length;
  const h = new Array<number>(n - 1);
  const delta = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; i++) {
    h[i] = xs[i + 1] - xs[i];
    delta[i] = (ys[i + 1] - ys[i]) / h[i];
  }

  const m = new Array<number>(n).fill(0);
  if (n === 2) {
    m[0] = delta[0];
    m[1] = delta[0];
    return m;
  }

  for (let i = 1; i < n - 1; i++) {
    if (delta[i - 1] === 0 || delta[i] === 0 || Math.sign(delta[i - 1]) !== Math.sign(delta[i])) {
      m[i] = 0;
    } else {
      const w1 = 2 * h[i] + h[i - 1];
      const w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / delta[i - 1] + w2 / delta[i]);
    }
  }

  m[0] = pchipOneSidedEndSlope(h[0], h[1], delta[0], delta[1]);
  m[n - 1] = pchipOneSidedEndSlope(h[n - 2], h[n - 3], delta[n - 2], delta[n - 3]);
  return m;
}

/**
 * Solve a dense square linear system `A x = b` via Gaussian elimination with partial pivoting.
 *
 * @param A - Square coefficient matrix (`n x n`)
 * @param b - Right-hand side vector (length `n`)
 * @param fnName - Caller name for error messages
 * @returns Solution vector `x`
 */
export function solveDenseLinear(A: number[][], b: number[], fnName = 'solve'): number[] {
  const n = A.length;
  if (n === 0) return [];
  return solvePivoted(A, b, 1e-14, fnName);
}

/**
 * Solve a general tridiagonal linear system in O(n) using banded Gaussian elimination
 * with partial pivoting (numerically stable even when not diagonally dominant).
 *
 * @param lower - Sub-diagonal entries (length `n - 1`)
 * @param diag - Main diagonal entries (length `n`)
 * @param upper - Super-diagonal entries (length `n - 1`)
 * @param rhs - Right-hand side vector (length `n`)
 * @param fnName - Caller name for error reporting
 * @returns Solution vector of length `n`
 */
export function solveTridiagPivoted(
  lower: readonly number[],
  diag: readonly number[],
  upper: readonly number[],
  rhs: readonly number[],
  fnName = 'solveTridiag'
): number[] {
  const n = diag.length;
  if (n === 0) return [];
  if (n === 1) {
    if (diag[0] === 0) throw new RangeError(`${fnName}: singular tridiagonal system`);
    return [rhs[0] / diag[0]];
  }

  const dl = new Float64Array(n - 1);
  const d = new Float64Array(n);
  const du = new Float64Array(n - 1);
  const du2 = new Float64Array(n - 2);
  const b = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    d[i] = diag[i];
    b[i] = rhs[i];
  }
  for (let i = 0; i < n - 1; i++) {
    dl[i] = lower[i];
    du[i] = upper[i];
  }

  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(d[i]) >= Math.abs(dl[i])) {
      if (d[i] === 0) throw new RangeError(`${fnName}: singular tridiagonal system`);
      const factor = dl[i] / d[i];
      d[i + 1] -= factor * du[i];
      if (i < n - 2) {
        du2[i] = 0;
      }
      b[i + 1] -= factor * b[i];
    } else {
      // Swap rows i and i+1
      const factor = d[i] / dl[i];
      d[i] = dl[i];
      const tempD = d[i + 1];
      d[i + 1] = du[i] - factor * tempD;
      du[i] = tempD;
      if (i < n - 2) {
        du2[i] = du[i + 1];
        du[i + 1] = -factor * du[i + 1];
      }
      const tempB = b[i];
      b[i] = b[i + 1];
      b[i + 1] = tempB - factor * b[i + 1];
    }
  }

  if (d[n - 1] === 0) throw new RangeError(`${fnName}: singular tridiagonal system`);

  const x = new Array<number>(n);
  x[n - 1] = b[n - 1] / d[n - 1];
  x[n - 2] = (b[n - 2] - du[n - 2] * x[n - 1]) / d[n - 2];
  for (let i = n - 3; i >= 0; i--) {
    x[i] = (b[i] - du[i] * x[i + 1] - du2[i] * x[i + 2]) / d[i];
  }
  return x;
}

/**
 * Solve a cyclic tridiagonal system `(T + u v^T) x = rhs` via Sherman-Morrison in O(n),
 * where `cornerBL` is entry `(n-1, 0)` and `cornerTR` is entry `(0, n-1)`.
 *
 * @param lower - Sub-diagonal entries (length `n - 1`)
 * @param diag - Main diagonal entries (length `n`)
 * @param upper - Super-diagonal entries (length `n - 1`)
 * @param cornerBL - Bottom-left corner entry `A[n-1][0]`
 * @param cornerTR - Top-right corner entry `A[0][n-1]`
 * @param rhs - Right-hand side vector (length `n`)
 * @param fnName - Caller name
 * @returns Solution vector of length `n`
 */
export function solveCyclicTridiag(
  lower: readonly number[],
  diag: readonly number[],
  upper: readonly number[],
  cornerBL: number,
  cornerTR: number,
  rhs: readonly number[],
  fnName = 'solveCyclicTridiag'
): number[] {
  const n = diag.length;
  if (n <= 3) {
    const A: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) A[i][i] = diag[i];
    for (let i = 0; i < n - 1; i++) {
      A[i + 1][i] = lower[i];
      A[i][i + 1] = upper[i];
    }
    if (n >= 2) {
      A[n - 1][0] += cornerBL;
      A[0][n - 1] += cornerTR;
    }
    return solveDenseLinear(A, [...rhs], fnName);
  }

  const gamma = diag[0] !== 0 ? -diag[0] : 1;
  const modDiag = [...diag];
  modDiag[0] -= gamma;
  modDiag[n - 1] -= (cornerBL * cornerTR) / gamma;

  const u = new Array<number>(n).fill(0);
  u[0] = gamma;
  u[n - 1] = cornerBL;

  const y = solveTridiagPivoted(lower, modDiag, upper, rhs, fnName);
  const z = solveTridiagPivoted(lower, modDiag, upper, u, fnName);

  const vDotY = y[0] + (cornerTR / gamma) * y[n - 1];
  const vDotZ = z[0] + (cornerTR / gamma) * z[n - 1];
  const factor = vDotY / (1 + vDotZ);

  const x = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    x[i] = y[i] - factor * z[i];
  }
  return x;
}

/**
 * Solve a banded linear system with `kl` sub-diagonals and `ku` super-diagonals using
 * LAPACK-style banded Gaussian elimination with partial pivoting.
 *
 * @param n - Matrix dimension
 * @param kl - Number of lower diagonals
 * @param ku - Number of upper diagonals
 * @param getEntry - Function `(row, col) => number` for `|row - col|` within band
 * @param rhs - Right-hand side vector (length `n`)
 * @param fnName - Caller name
 * @returns Solution vector of length `n`
 */
export function solveBandedPivoted(
  n: number,
  kl: number,
  ku: number,
  getEntry: (row: number, col: number) => number,
  rhs: readonly number[],
  fnName = 'solveBanded'
): number[] {
  if (n === 0) return [];
  const bw = kl + ku + kl + 1; // rows in band storage
  // Store entry A(i, j) at ab[(kl + ku + i - j) * n + j]
  const ab = new Float64Array(bw * n);
  const offset = kl + ku;
  for (let i = 0; i < n; i++) {
    const jMin = Math.max(0, i - kl);
    const jMax = Math.min(n - 1, i + ku);
    for (let j = jMin; j <= jMax; j++) {
      ab[(offset + i - j) * n + j] = getEntry(i, j);
    }
  }
  const b = new Float64Array(rhs);

  for (let k = 0; k < n; k++) {
    const iMax = Math.min(n - 1, k + kl);
    let pivRow = k;
    let pivAbs = Math.abs(ab[offset * n + k]);
    for (let i = k + 1; i <= iMax; i++) {
      const v = Math.abs(ab[(offset + i - k) * n + k]);
      if (v > pivAbs) {
        pivAbs = v;
        pivRow = i;
      }
    }
    if (pivAbs === 0) {
      throw new RangeError(`${fnName}: singular banded matrix`);
    }
    const jMax = Math.min(n - 1, k + ku + kl);
    if (pivRow !== k) {
      for (let j = k; j <= jMax; j++) {
        const idx1 = (offset + k - j) * n + j;
        const idx2 = (offset + pivRow - j) * n + j;
        const tmp = ab[idx1];
        ab[idx1] = ab[idx2];
        ab[idx2] = tmp;
      }
      const tb = b[k];
      b[k] = b[pivRow];
      b[pivRow] = tb;
    }
    const piv = ab[offset * n + k];
    for (let i = k + 1; i <= iMax; i++) {
      const factor = ab[(offset + i - k) * n + k] / piv;
      ab[(offset + i - k) * n + k] = 0;
      for (let j = k + 1; j <= jMax; j++) {
        ab[(offset + i - j) * n + j] -= factor * ab[(offset + k - j) * n + j];
      }
      b[i] -= factor * b[k];
    }
  }

  const x = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    let sum = b[i];
    const jMax = Math.min(n - 1, i + ku + kl);
    for (let j = i + 1; j <= jMax; j++) {
      sum -= ab[(offset + i - j) * n + j] * x[j];
    }
    x[i] = sum / ab[offset * n + i];
  }
  return x;
}

/**
 * Solve a linear least-squares problem `min ||A x - b||_2` via Householder QR
 * (with column-norm tolerance for rank-deficient systems).
 *
 * @param A - Design matrix (`m x n` with `m >= n`)
 * @param b - Target vector (length `m`)
 * @param fnName - Caller name
 * @returns Least-squares solution vector `x` of length `n`
 */
export function solveLeastSquaresQR(
  A: readonly (readonly number[])[],
  b: readonly number[],
  fnName = 'solveLeastSquares'
): number[] {
  const m = A.length;
  if (m === 0) return [];
  const n = A[0].length;
  if (n === 0) return [];
  if (m < n) {
    throw new RangeError(`${fnName}: underdetermined system (${m} equations, ${n} unknowns)`);
  }

  // Copy into mutable column-major or row-major arrays
  const R: number[][] = Array.from({ length: m }, (_, i) => Array.from(A[i]));
  const rhs = Array.from(b);

  for (let k = 0; k < n; k++) {
    let normSq = 0;
    for (let i = k; i < m; i++) normSq += R[i][k] * R[i][k];
    const norm = Math.sqrt(normSq);
    if (norm === 0) continue;
    const sign = R[k][k] >= 0 ? 1 : -1;
    const u0 = R[k][k] + sign * norm;
    const v = new Float64Array(m - k);
    v[0] = 1;
    let vNormSq = 1;
    for (let i = k + 1; i < m; i++) {
      const vi = R[i][k] / u0;
      v[i - k] = vi;
      vNormSq += vi * vi;
    }
    const beta = 2 / vNormSq;
    R[k][k] = -sign * norm;
    for (let i = k + 1; i < m; i++) R[i][k] = 0;

    for (let j = k + 1; j < n; j++) {
      let dot = 0;
      for (let i = k; i < m; i++) dot += v[i - k] * R[i][j];
      const scale = beta * dot;
      for (let i = k; i < m; i++) R[i][j] -= scale * v[i - k];
    }

    let dotB = 0;
    for (let i = k; i < m; i++) dotB += v[i - k] * rhs[i];
    const scaleB = beta * dotB;
    for (let i = k; i < m; i++) rhs[i] -= scaleB * v[i - k];
  }

  const x = new Array<number>(n).fill(0);
  let maxDiag = 0;
  for (let i = 0; i < n; i++) maxDiag = Math.max(maxDiag, Math.abs(R[i][i]));
  const tol = 1e-14 * Math.max(1, maxDiag);

  for (let i = n - 1; i >= 0; i--) {
    let sum = rhs[i];
    for (let j = i + 1; j < n; j++) sum -= R[i][j] * x[j];
    if (Math.abs(R[i][i]) <= tol) {
      x[i] = 0;
    } else {
      x[i] = sum / R[i][i];
    }
  }
  return x;
}

/**
 * Compute the right singular vector corresponding to the smallest singular value
 * of an `m x n` matrix `A` using one-sided Jacobi SVD (avoids forming `A^T A` so
 * tiny singular values near `1e-15` are resolved accurately).
 *
 * @param A - Real matrix of shape `[m, n]`
 * @returns Unit right singular vector `v` of length `n` and smallest singular value `sigma`
 */
export function smallestRightSingularVector(A: readonly (readonly number[])[]): {
  vector: number[];
  sigma: number;
} {
  const m = A.length;
  const n = A[0].length;
  if (n === 1) {
    let s = 0;
    for (let i = 0; i < m; i++) s += A[i][0] * A[i][0];
    return { vector: [1], sigma: Math.sqrt(s) };
  }

  // Columns of B start as columns of A; V starts as identity (n x n).
  const B: Float64Array[] = Array.from({ length: n }, (_, j) => {
    const col = new Float64Array(m);
    for (let i = 0; i < m; i++) col[i] = A[i][j];
    return col;
  });
  const V: Float64Array[] = Array.from({ length: n }, (_, j) => {
    const col = new Float64Array(n);
    col[j] = 1;
    return col;
  });

  const maxSweeps = 40;
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let maxCos = 0;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const bp = B[p];
        const bq = B[q];
        let app = 0;
        let aqq = 0;
        let apq = 0;
        for (let i = 0; i < m; i++) {
          app += bp[i] * bp[i];
          aqq += bq[i] * bq[i];
          apq += bp[i] * bq[i];
        }
        const denom = Math.sqrt(app * aqq);
        if (denom === 0) continue;
        const cosAngle = Math.abs(apq) / denom;
        if (cosAngle > maxCos) maxCos = cosAngle;
        if (cosAngle <= 1e-15) continue;

        const tau = (aqq - app) / (2 * apq);
        const t =
          tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;

        for (let i = 0; i < m; i++) {
          const x = bp[i];
          const y = bq[i];
          bp[i] = c * x - s * y;
          bq[i] = s * x + c * y;
        }
        const vp = V[p];
        const vq = V[q];
        for (let i = 0; i < n; i++) {
          const x = vp[i];
          const y = vq[i];
          vp[i] = c * x - s * y;
          vq[i] = s * x + c * y;
        }
      }
    }
    if (maxCos <= 1e-14) break;
  }

  let minIdx = 0;
  let minNormSq = Infinity;
  for (let j = 0; j < n; j++) {
    let s = 0;
    const bj = B[j];
    for (let i = 0; i < m; i++) s += bj[i] * bj[i];
    if (s < minNormSq) {
      minNormSq = s;
      minIdx = j;
    }
  }
  return { vector: Array.from(V[minIdx]), sigma: Math.sqrt(minNormSq) };
}

/**
 * Find all real roots of a polynomial given in descending power order
 * `c[0] x^d + c[1] x^(d-1) + ... + c[d] = 0`.
 *
 * Uses exact formulas for degrees 1-3 and Aberth-Ehrlich iteration for degree >= 4.
 *
 * @param coeffsDesc - Polynomial coefficients in descending powers
 * @returns Sorted array of real roots
 */
export function realPolynomialRoots(coeffsDesc: readonly number[]): number[] {
  // Trim leading zeros (including roundoff-noise leading terms such as 8.88e-16 on quadratics)
  let maxAbs = 0;
  for (let i = 0; i < coeffsDesc.length; i++) {
    const a = Math.abs(coeffsDesc[i]);
    if (a > maxAbs) maxAbs = a;
  }
  if (maxAbs === 0) return [];
  const leadTol = 1e-13 * maxAbs;
  let start = 0;
  while (start < coeffsDesc.length && Math.abs(coeffsDesc[start]) <= leadTol) {
    start++;
  }
  const c = coeffsDesc.slice(start);
  const d = c.length - 1;
  if (d <= 0) return [];

  // Normalize to monic
  const lead = c[0];
  const p = c.map((v) => v / lead);

  if (d === 1) {
    return [-p[1]];
  }
  if (d === 2) {
    const disc = p[1] * p[1] - 4 * p[2];
    if (disc < -1e-14) return [];
    if (disc <= 0) return [-0.5 * p[1]];
    const sq = Math.sqrt(disc);
    const r1 = (-p[1] - sq) / 2;
    const r2 = (-p[1] + sq) / 2;
    return [r1, r2].sort((a, b) => a - b);
  }
  if (d === 3) {
    // Depressed cubic: y^3 + py + q = 0 where x = y - a/3
    const a = p[1];
    const b = p[2];
    const cc = p[3];
    const a3 = a / 3;
    const pp = b - a * a3;
    const qq = 2 * a3 * a3 * a3 - a3 * b + cc;
    const disc = (qq * qq) / 4 + (pp * pp * pp) / 27;
    const roots: number[] = [];
    if (disc > 1e-14) {
      const sq = Math.sqrt(disc);
      const u = Math.cbrt(-qq / 2 + sq);
      const v = Math.cbrt(-qq / 2 - sq);
      roots.push(u + v - a3);
    } else if (Math.abs(disc) <= 1e-14) {
      if (Math.abs(pp) <= 1e-14 && Math.abs(qq) <= 1e-14) {
        roots.push(-a3);
      } else {
        const u = Math.cbrt(-qq / 2);
        roots.push(2 * u - a3, -u - a3);
      }
    } else {
      const r = Math.sqrt(-pp / 3);
      const cosArg = Math.max(-1, Math.min(1, -qq / (2 * r * r * r)));
      const phi = Math.acos(cosArg);
      roots.push(
        2 * r * Math.cos(phi / 3) - a3,
        2 * r * Math.cos((phi + 2 * Math.PI) / 3) - a3,
        2 * r * Math.cos((phi + 4 * Math.PI) / 3) - a3
      );
    }
    // One Newton polish step per root
    for (let i = 0; i < roots.length; i++) {
      let x = roots[i];
      for (let it = 0; it < 3; it++) {
        const fx = ((x + p[1]) * x + p[2]) * x + p[3];
        const dfx = (3 * x + 2 * p[1]) * x + p[2];
        if (Math.abs(dfx) > 1e-15) x -= fx / dfx;
      }
      roots[i] = x;
    }
    return roots.sort((x, y) => x - y);
  }

  // Degree >= 4: Aberth-Ehrlich method on complex plane
  let maxCoeff = 0;
  for (let i = 1; i <= d; i++) maxCoeff = Math.max(maxCoeff, Math.abs(p[i]));
  const radius = 1 + maxCoeff;
  const re = new Float64Array(d);
  const im = new Float64Array(d);
  for (let k = 0; k < d; k++) {
    const angle = (2 * Math.PI * k) / d + 0.123456789;
    re[k] = radius * Math.cos(angle);
    im[k] = radius * Math.sin(angle);
  }

  for (let iter = 0; iter < 120; iter++) {
    let maxStep = 0;
    for (let k = 0; k < d; k++) {
      const zr = re[k];
      const zi = im[k];
      // Evaluate p(z) and p'(z) via Horner
      let pr = 1;
      let pi = 0;
      let dpr = 0;
      let dpi = 0;
      for (let j = 1; j <= d; j++) {
        const ndpr = dpr * zr - dpi * zi + pr;
        const ndpi = dpr * zi + dpi * zr + pi;
        dpr = ndpr;
        dpi = ndpi;
        const npr = pr * zr - pi * zi + p[j];
        const npi = pr * zi + pi * zr;
        pr = npr;
        pi = npi;
      }
      const dpNorm = dpr * dpr + dpi * dpi;
      if (dpNorm === 0) continue;
      // w = p(z) / p'(z)
      const wr = (pr * dpr + pi * dpi) / dpNorm;
      const wi = (pi * dpr - pr * dpi) / dpNorm;

      let sr = 0;
      let si = 0;
      for (let j = 0; j < d; j++) {
        if (j === k) continue;
        const dr = zr - re[j];
        const di = zi - im[j];
        const dn = dr * dr + di * di;
        if (dn === 0) continue;
        sr += dr / dn;
        si -= di / dn;
      }

      // denom = 1 - w * s
      const denR = 1 - (wr * sr - wi * si);
      const denI = -(wr * si + wi * sr);
      const denNorm = denR * denR + denI * denI;
      if (denNorm === 0) continue;
      const stepR = (wr * denR + wi * denI) / denNorm;
      const stepI = (wi * denR - wr * denI) / denNorm;
      re[k] -= stepR;
      im[k] -= stepI;
      const stepMag = Math.hypot(stepR, stepI);
      if (stepMag > maxStep) maxStep = stepMag;
    }
    if (maxStep <= 1e-14) break;
  }

  const realRoots: number[] = [];
  for (let k = 0; k < d; k++) {
    if (Math.abs(im[k]) <= 1e-7 * Math.max(1, Math.abs(re[k]))) {
      let x = re[k];
      for (let it = 0; it < 4; it++) {
        let fx = 1;
        let dfx = 0;
        for (let j = 1; j <= d; j++) {
          dfx = dfx * x + fx;
          fx = fx * x + p[j];
        }
        if (Math.abs(dfx) > 1e-15) x -= fx / dfx;
      }
      realRoots.push(x);
    }
  }
  return realRoots.sort((a, b) => a - b);
}

/**
 * Evaluate a polynomial in descending powers `c[0]*x^(k-1) + ... + c[k-1]` via Horner's method.
 *
 * @param coeffsDesc - Coefficients in descending power order
 * @param x - Evaluation point
 * @returns Polynomial value at `x`
 */
export function hornerDesc(coeffsDesc: readonly number[], x: number): number {
  let acc = 0;
  for (let i = 0; i < coeffsDesc.length; i++) {
    acc = acc * x + coeffsDesc[i];
  }
  return acc;
}
