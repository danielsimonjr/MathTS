/**
 * Shared validation, option checking, and dense linear-algebra helpers
 * for optimization and root-finding routines.
 *
 * @packageDocumentation
 */

import { norm2, pairwiseDot } from '@danielsimonjr/mathts-core';
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { solvePivoted } from '../matrix-numerics/solve-pivoted.js';

export { norm2, pairwiseDot as vecDot };

/** Machine epsilon for IEEE-754 double precision. */
export const MACHINE_EPS = 2.220446049250313e-16;

/** Square root of machine epsilon (~1.49e-8), used for forward finite differences. */
export const SQRT_EPS = Math.sqrt(MACHINE_EPS);

/** Cube root of machine epsilon (~6.055e-6), used for central finite differences. */
export const CBRT_EPS = Math.cbrt(MACHINE_EPS);

/** A lower/upper box bound pair where `null` or `undefined` denotes an unbounded side. */
export type BoundPair = readonly [number | null | undefined, number | null | undefined];

/** Box bounds accepted by optimizers: per-coordinate pairs or `{ lb, ub }` vectors. */
export type BoxBoundsInput =
  | readonly BoundPair[]
  | {
      readonly lb: readonly (number | null | undefined)[] | number;
      readonly ub: readonly (number | null | undefined)[] | number;
    };

/**
 * Validate that every own enumerable key in `opts` belongs to `allowed`.
 * Throws a `TypeError` naming the unknown option key so misspelled or unsupported
 * options are never silently ignored.
 *
 * @param fnName - Caller function name included in the error message.
 * @param opts - Options object supplied by the caller.
 * @param allowed - Set of recognized option keys.
 */
export function assertKnownOptions(
  fnName: string,
  opts: object | undefined,
  allowed: ReadonlySet<string>
): void {
  if (opts === undefined) return;
  if (typeof opts !== 'object' || opts === null || Array.isArray(opts)) {
    throw new TypeError(`${fnName}: options must be a plain object`);
  }
  for (const key of Object.keys(opts)) {
    if (!allowed.has(key)) {
      throw new TypeError(`${fnName}: unknown option "${key}"`);
    }
  }
}

/**
 * Assert that `fn` is callable.
 *
 * @param fnName - Caller function name.
 * @param fn - Candidate callback.
 * @param label - Parameter name for the error message.
 */
export function assertOptCallable(fnName: string, fn: unknown, label = 'f'): void {
  if (typeof fn !== 'function') {
    throw new TypeError(`${fnName}: ${label} must be a function`);
  }
}

/**
 * Assert that `x` is a finite number.
 *
 * @param fnName - Caller function name.
 * @param x - Scalar value to check.
 * @param label - Parameter name for the error message.
 * @returns The validated finite number.
 */
export function assertOptFiniteScalar(fnName: string, x: unknown, label = 'x'): number {
  if (typeof x !== 'number' || !Number.isFinite(x)) {
    throw new TypeError(`${fnName}: ${label} must be a finite number`);
  }
  return x;
}

/**
 * Convert an array-like numeric sequence to a fresh `number[]`, validating that it is
 * non-empty and contains only finite numbers.
 *
 * @param fnName - Caller function name.
 * @param input - Input vector (`number[]` or typed array).
 * @param label - Parameter name for the error message.
 * @param allowEmpty - Whether an empty array is permitted (default `false`).
 * @returns Fresh finite `number[]`.
 */
export function assertOptFiniteVector(
  fnName: string,
  input: unknown,
  label = 'x0',
  allowEmpty = false
): number[] {
  if (
    !Array.isArray(input) &&
    !(input instanceof Float64Array) &&
    !(input instanceof Float32Array)
  ) {
    throw new TypeError(`${fnName}: ${label} must be an array of finite numbers`);
  }
  const n = input.length;
  if (!allowEmpty && n === 0) {
    throw new TypeError(`${fnName}: ${label} must be non-empty`);
  }
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const v: unknown = input[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new TypeError(`${fnName}: ${label}[${i}] must be a finite number`);
    }
    out[i] = v;
  }
  return out;
}

/**
 * Convert an array-like numeric sequence to a fresh `number[]` allowing non-finite numbers
 * (for routines like `rosen` that propagate `NaN`/`Infinity` inside arrays).
 *
 * @param fnName - Caller function name.
 * @param input - Input vector.
 * @param label - Parameter name.
 * @returns Fresh `number[]`.
 */
export function toNumberArray(fnName: string, input: unknown, label = 'x'): number[] {
  if (
    !Array.isArray(input) &&
    !(input instanceof Float64Array) &&
    !(input instanceof Float32Array)
  ) {
    throw new TypeError(`${fnName}: ${label} must be an array of numbers`);
  }
  const n = input.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const v: unknown = input[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fnName}: ${label}[${i}] must be a number`);
    }
    out[i] = v;
  }
  return out;
}

/**
 * Normalize box bounds to `n` pairs `[lo, hi]` with `-Infinity`/`+Infinity` for open sides.
 *
 * @param fnName - Caller function name.
 * @param bounds - Bounds as `[lo, hi][]` or `{ lb, ub }`.
 * @param n - Expected number of variables.
 * @returns Array of `n` validated `[lo, hi]` pairs.
 */
export function normalizeBounds(
  fnName: string,
  bounds: BoxBoundsInput | undefined,
  n: number
): [number, number][] | undefined {
  if (bounds === undefined) return undefined;
  const out: [number, number][] = new Array<[number, number]>(n);
  if (Array.isArray(bounds)) {
    if (bounds.length !== n) {
      throw new RangeError(
        `${fnName}: bounds length (${bounds.length}) must match dimension (${n})`
      );
    }
    for (let i = 0; i < n; i++) {
      const pair = bounds[i];
      if (!Array.isArray(pair) || pair.length !== 2) {
        throw new TypeError(`${fnName}: bounds[${i}] must be a [lo, hi] pair`);
      }
      const lo = pair[0] === null || pair[0] === undefined ? -Infinity : pair[0];
      const hi = pair[1] === null || pair[1] === undefined ? Infinity : pair[1];
      if (
        typeof lo !== 'number' ||
        typeof hi !== 'number' ||
        Number.isNaN(lo) ||
        Number.isNaN(hi)
      ) {
        throw new TypeError(`${fnName}: bounds[${i}] entries must be numbers (not NaN)`);
      }
      if (lo > hi) {
        throw new RangeError(
          `${fnName}: lower bound (${lo}) exceeds upper bound (${hi}) at index ${i}`
        );
      }
      out[i] = [lo, hi];
    }
    return out;
  }
  const { lb, ub } = bounds as {
    readonly lb: readonly (number | null | undefined)[] | number;
    readonly ub: readonly (number | null | undefined)[] | number;
  };
  for (let i = 0; i < n; i++) {
    const rawLo = typeof lb === 'number' ? lb : lb[i];
    const rawHi = typeof ub === 'number' ? ub : ub[i];
    if (typeof lb !== 'number' && lb.length !== n) {
      throw new RangeError(`${fnName}: lb length (${lb.length}) must match dimension (${n})`);
    }
    if (typeof ub !== 'number' && ub.length !== n) {
      throw new RangeError(`${fnName}: ub length (${ub.length}) must match dimension (${n})`);
    }
    const lo = rawLo === null || rawLo === undefined ? -Infinity : rawLo;
    const hi = rawHi === null || rawHi === undefined ? Infinity : rawHi;
    if (typeof lo !== 'number' || typeof hi !== 'number' || Number.isNaN(lo) || Number.isNaN(hi)) {
      throw new TypeError(`${fnName}: bound entries must be numbers (not NaN)`);
    }
    if (lo > hi) {
      throw new RangeError(
        `${fnName}: lower bound (${lo}) exceeds upper bound (${hi}) at index ${i}`
      );
    }
    out[i] = [lo, hi];
  }
  return out;
}

/**
 * Clamp `x` into box `bounds` (returns a fresh copy).
 *
 * @param x - Point to project.
 * @param bounds - Optional box bounds.
 * @returns Projected vector.
 */
export function projectBounds(
  x: readonly number[],
  bounds: readonly [number, number][] | undefined
): number[] {
  if (!bounds) return x.slice();
  const out = new Array<number>(x.length);
  for (let i = 0; i < x.length; i++) {
    const [lo, hi] = bounds[i];
    out[i] = x[i] < lo ? lo : x[i] > hi ? hi : x[i];
  }
  return out;
}

/**
 * Compute the projected gradient `x - project(x - g, bounds)` (equals `g` when unconstrained).
 *
 * @param x - Current point.
 * @param g - Objective gradient at `x`.
 * @param bounds - Optional box bounds.
 * @returns Projected gradient vector.
 */
export function projectedGradient(
  x: readonly number[],
  g: readonly number[],
  bounds: readonly [number, number][] | undefined
): number[] {
  if (!bounds) return g.slice();
  const out = new Array<number>(x.length);
  for (let i = 0; i < x.length; i++) {
    const [lo, hi] = bounds[i];
    const cand = x[i] - g[i];
    const proj = cand < lo ? lo : cand > hi ? hi : cand;
    out[i] = x[i] - proj;
  }
  return out;
}

/** Infinity norm `max_i |v_i|`. */
export function vecNormInf(v: readonly number[]): number {
  let m = 0;
  for (let i = 0; i < v.length; i++) {
    const a = Math.abs(v[i]);
    if (Number.isNaN(a)) return NaN;
    if (a > m) m = a;
  }
  return m;
}

/** Dense matrix-vector product `A * v`. */
export function optMatVec(A: readonly (readonly number[])[], v: readonly number[]): number[] {
  const m = A.length;
  const out = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    const row = A[i];
    let s = 0;
    for (let j = 0; j < v.length; j++) s += row[j] * v[j];
    out[i] = s;
  }
  return out;
}

/** Dense transpose matrix-vector product `A^T * v`. */
export function matTVec(A: readonly (readonly number[])[], v: readonly number[]): number[] {
  const m = A.length;
  const n = m > 0 ? A[0].length : 0;
  const out = new Array<number>(n).fill(0);
  for (let i = 0; i < m; i++) {
    const vi = v[i];
    const row = A[i];
    for (let j = 0; j < n; j++) out[j] += row[j] * vi;
  }
  return out;
}

/** Construct an `n x n` scaled identity matrix `scale * I`. */
export function optEyeMatrix(n: number, scale = 1): number[][] {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? scale : 0))
  );
}

/**
 * Solve a square linear system `A x = b` via pivoted Gaussian elimination.
 *
 * @param A - Square matrix.
 * @param b - Right-hand side vector.
 * @param fnName - Caller name for singular error messages.
 * @param pivotTol - Relative pivot cancellation tolerance (default `1e-14`).
 * @returns Solution vector `x`.
 */
export function optSolveLinear(
  A: readonly (readonly number[])[],
  b: readonly number[],
  fnName = 'optimize',
  pivotTol = 1e-14
): number[] {
  const copyA = A.map((row) => row.slice());
  return solvePivoted(copyA, b.slice(), pivotTol, fnName);
}

/**
 * Lower-triangular Cholesky factorization `A = L L^T` for symmetric positive definite `A`.
 * Returns `null` if `A` is not positive definite.
 *
 * @param A - Symmetric matrix.
 * @returns Lower-triangular factor `L`, or `null` if not positive definite.
 */
export function optCholeskyFactor(A: readonly (readonly number[])[]): number[][] | null {
  const n = A.length;
  const L: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (!(s > 0) || !Number.isFinite(s)) return null;
        L[i][j] = Math.sqrt(s);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return L;
}

/**
 * Solve `L y = b` for lower-triangular `L`.
 */
export function solveLower(L: readonly (readonly number[])[], b: readonly number[]): number[] {
  const n = L.length;
  const y = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let j = 0; j < i; j++) s -= L[i][j] * y[j];
    y[i] = s / L[i][i];
  }
  return y;
}

/**
 * Solve `L^T x = y` for lower-triangular `L`.
 */
export function solveUpperFromLowerT(
  L: readonly (readonly number[])[],
  y: readonly number[]
): number[] {
  const n = L.length;
  const x = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let j = i + 1; j < n; j++) s -= L[j][i] * x[j];
    x[i] = s / L[i][i];
  }
  return x;
}

/**
 * Solve symmetric positive definite system `A x = b` via Cholesky factorization.
 * Returns `null` if `A` is not positive definite.
 */
export function choleskySolve(
  A: readonly (readonly number[])[],
  b: readonly number[]
): number[] | null {
  const L = optCholeskyFactor(A);
  if (!L) return null;
  return solveUpperFromLowerT(L, solveLower(L, b));
}

/**
 * Compute symmetric matrix inverse via Cholesky or pivoted elimination.
 * Returns `null` if `A` is singular.
 */
export function invertOptSquareMatrix(A: readonly (readonly number[])[]): number[][] | null {
  const n = A.length;
  const inv: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let col = 0; col < n; col++) {
    const e = new Array<number>(n).fill(0);
    e[col] = 1;
    let x: number[];
    try {
      x = optSolveLinear(A, e, 'invertOptSquareMatrix', 1e-14);
    } catch {
      return null;
    }
    for (let i = 0; i < n; i++) inv[i][col] = x[i];
  }
  return inv;
}

/**
 * Householder QR least-squares solver for `min ||A x - b||_2` with `m >= n`.
 * Supports full-rank and rank-deficient matrices via column pivoting when needed.
 *
 * @param A - Coefficient matrix (`m x n`).
 * @param b - Right-hand side vector (length `m`).
 * @param rcond - Relative tolerance for small diagonal entries of `R` (default `1e-12`).
 * @returns Least-squares solution vector `x` (length `n`) and estimated numerical rank.
 */
export function qrLeastSquares(
  A: readonly (readonly number[])[],
  b: readonly number[],
  rcond = 1e-12
): { x: number[]; rank: number } {
  const m = A.length;
  const n = m > 0 ? A[0].length : 0;
  if (m === 0 || n === 0) return { x: new Array<number>(n).fill(0), rank: 0 };

  // Householder QR with column pivoting on copy R and rhs y.
  const R = A.map((row) => row.slice());
  const y = b.slice();
  const perm = Array.from({ length: n }, (_, i) => i);
  const colNormSq = new Array<number>(n).fill(0);
  for (let j = 0; j < n; j++) {
    let s = 0;
    for (let i = 0; i < m; i++) s += R[i][j] * R[i][j];
    colNormSq[j] = s;
  }

  const kMax = Math.min(m, n);
  for (let k = 0; k < kMax; k++) {
    // Select pivot column with maximum remaining norm.
    let piv = k;
    let maxNorm = colNormSq[k];
    for (let j = k + 1; j < n; j++) {
      if (colNormSq[j] > maxNorm) {
        maxNorm = colNormSq[j];
        piv = j;
      }
    }
    if (piv !== k) {
      for (let i = 0; i < m; i++) {
        const tmp = R[i][k];
        R[i][k] = R[i][piv];
        R[i][piv] = tmp;
      }
      const tp = perm[k];
      perm[k] = perm[piv];
      perm[piv] = tp;
      const tn = colNormSq[k];
      colNormSq[k] = colNormSq[piv];
      colNormSq[piv] = tn;
    }

    // Householder reflection for column k below row k.
    let normCol = 0;
    for (let i = k; i < m; i++) normCol += R[i][k] * R[i][k];
    normCol = Math.sqrt(normCol);
    if (normCol === 0) continue;

    const alpha = R[k][k] >= 0 ? -normCol : normCol;
    const v = new Array<number>(m - k);
    v[0] = R[k][k] - alpha;
    for (let i = k + 1; i < m; i++) v[i - k] = R[i][k];
    const vNormSq = pairwiseDot(v, v);
    if (vNormSq === 0) continue;
    const beta = 2 / vNormSq;

    R[k][k] = alpha;
    for (let i = k + 1; i < m; i++) R[i][k] = 0;

    for (let j = k + 1; j < n; j++) {
      let s = 0;
      for (let i = k; i < m; i++) s += v[i - k] * R[i][j];
      const scale = beta * s;
      for (let i = k; i < m; i++) R[i][j] -= scale * v[i - k];
      // Recompute exact remaining column norm to avoid drift.
      let ns = 0;
      for (let i = k + 1; i < m; i++) ns += R[i][j] * R[i][j];
      colNormSq[j] = ns;
    }

    let sy = 0;
    for (let i = k; i < m; i++) sy += v[i - k] * y[i];
    const scaleY = beta * sy;
    for (let i = k; i < m; i++) y[i] -= scaleY * v[i - k];
  }

  const maxDiag = kMax > 0 ? Math.abs(R[0][0]) : 0;
  const cutoff = maxDiag * rcond * Math.max(m, n);
  let rank = 0;
  for (let k = 0; k < kMax; k++) {
    if (Math.abs(R[k][k]) > cutoff) rank++;
    else break;
  }

  const z = new Array<number>(n).fill(0);
  if (rank === n) {
    for (let i = rank - 1; i >= 0; i--) {
      let s = y[i];
      for (let j = i + 1; j < rank; j++) s -= R[i][j] * z[j];
      z[i] = s / R[i][i];
    }
  } else if (rank > 0) {
    // Minimum-norm solution for rank-deficient or underdetermined system:
    // Solve min ||z||_2 s.t. R_{11} z_1 + R_{12} z_2 = y_1 via normal equations of the row space.
    const Rr: number[][] = Array.from({ length: rank }, (_, i) => R[i].slice());
    // Compute Rr * Rr^T (rank x rank, symmetric positive definite) and solve (Rr Rr^T) w = y_1, z = Rr^T w.
    const G: number[][] = Array.from({ length: rank }, () => new Array<number>(rank).fill(0));
    for (let i = 0; i < rank; i++) {
      for (let j = i; j < rank; j++) {
        let s = 0;
        for (let c = 0; c < n; c++) s += Rr[i][c] * Rr[j][c];
        G[i][j] = s;
        G[j][i] = s;
      }
    }
    const yr = y.slice(0, rank);
    const w = choleskySolve(G, yr) ?? optSolveLinear(G, yr, 'qrLeastSquares', 1e-14);
    for (let c = 0; c < n; c++) {
      let s = 0;
      for (let i = 0; i < rank; i++) s += Rr[i][c] * w[i];
      z[c] = s;
    }
  }

  const x = new Array<number>(n);
  for (let j = 0; j < n; j++) x[perm[j]] = z[j];
  return { x, rank };
}

/**
 * Compute central-difference gradient of a scalar objective `f` at `x`.
 *
 * @param f - Scalar objective.
 * @param x - Point of evaluation.
 * @param stepScale - Relative step scale (default `CBRT_EPS`).
 * @returns Approximate gradient vector and number of function evaluations used.
 */
export function finiteDiffGrad(
  f: (x: number[]) => number,
  x: readonly number[],
  stepScale = CBRT_EPS
): { grad: number[]; nfev: number } {
  const n = x.length;
  const g = new Array<number>(n);
  const work = x.slice();
  for (let i = 0; i < n; i++) {
    const xi = work[i];
    const h = Math.max(1, Math.abs(xi)) * stepScale;
    work[i] = xi + h;
    const fp = f(work);
    work[i] = xi - h;
    const fm = f(work);
    work[i] = xi;
    g[i] = (fp - fm) / (2 * h);
  }
  return { grad: g, nfev: 2 * n };
}

/**
 * Compute central-difference Hessian of `f` (or Jacobian of `grad` when supplied).
 *
 * @param f - Scalar objective.
 * @param x - Evaluation point.
 * @param grad - Optional analytic gradient for more accurate O(n) finite-difference Hessian.
 * @returns Symmetric Hessian approximation and evaluation counts.
 */
export function finiteDiffHess(
  f: (x: number[]) => number,
  x: readonly number[],
  grad?: (x: number[]) => number[]
): { hess: number[][]; nfev: number; njev: number } {
  const n = x.length;
  const H: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  if (grad) {
    const work = x.slice();
    for (let j = 0; j < n; j++) {
      const xj = work[j];
      const h = Math.max(1, Math.abs(xj)) * CBRT_EPS;
      work[j] = xj + h;
      const gp = grad(work);
      work[j] = xj - h;
      const gm = grad(work);
      work[j] = xj;
      for (let i = 0; i < n; i++) {
        H[i][j] = (gp[i] - gm[i]) / (2 * h);
      }
    }
    // Symmetrize
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const avg = 0.5 * (H[i][j] + H[j][i]);
        H[i][j] = avg;
        H[j][i] = avg;
      }
    }
    return { hess: H, nfev: 0, njev: 2 * n };
  }

  const hScale = Math.pow(MACHINE_EPS, 0.25);
  const f0 = f(x.slice());
  let nfev = 1;
  const steps = x.map((xi) => Math.max(1, Math.abs(xi)) * hScale);
  const fPlus = new Array<number>(n);
  const fMinus = new Array<number>(n);
  const work = x.slice();
  for (let i = 0; i < n; i++) {
    work[i] = x[i] + steps[i];
    fPlus[i] = f(work);
    work[i] = x[i] - steps[i];
    fMinus[i] = f(work);
    work[i] = x[i];
    nfev += 2;
    H[i][i] = (fPlus[i] - 2 * f0 + fMinus[i]) / (steps[i] * steps[i]);
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      work[i] = x[i] + steps[i];
      work[j] = x[j] + steps[j];
      const fpp = f(work);
      work[i] = x[i] + steps[i];
      work[j] = x[j] - steps[j];
      const fpm = f(work);
      work[i] = x[i] - steps[i];
      work[j] = x[j] + steps[j];
      const fmp = f(work);
      work[i] = x[i] - steps[i];
      work[j] = x[j] - steps[j];
      const fmm = f(work);
      work[i] = x[i];
      work[j] = x[j];
      nfev += 4;
      const hij = (fpp - fpm - fmp + fmm) / (4 * steps[i] * steps[j]);
      H[i][j] = hij;
      H[j][i] = hij;
    }
  }
  return { hess: H, nfev, njev: 0 };
}

/** Throw a standardized convergence `NumericError`. */
export function convergenceError(fn: string, message: string): NumericError {
  return new NumericError({ reason: 'convergence', fn, message });
}
