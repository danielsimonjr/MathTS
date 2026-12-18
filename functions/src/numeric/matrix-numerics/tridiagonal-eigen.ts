import { NumericError } from '@danielsimonjr/mathts-core/internal';
/**
 * Eigenvalues and eigenvectors of a real symmetric tridiagonal matrix.
 *
 * Internal module (not exported from the package). It serves the Gauss rules of
 * `numeric/quadrature/weighted-gauss-nodes.ts` (Golub–Welsch) and the Mathieu functions of `special/wave-and-other/mathieu.ts`:
 *
 * - {@link symTridiagEigenvalues}: every eigenvalue, by the implicit QL method with Wilkinson
 *   shifts (O(n²), ascending order).
 * - {@link symTridiagEigenvalue}: one eigenvalue by Sturm-sequence bisection (O(n) per step), to
 *   an absolute error of a few units in the last place of the norm of the matrix.
 * - {@link symTridiagEigenvector}: the unit eigenvector of one eigenvalue, by inverse iteration
 *   with a tridiagonal LU factorisation that pivots rows (O(n) per step).
 *
 * The matrix has the diagonal `diag` (length n) and the sub- and super-diagonal `off`
 * (length n − 1, `off[i]` couples `i` and `i + 1`).
 *
 * @packageDocumentation
 */

/** QL iterations per eigenvalue before the method gives up (it needs 2 to 3 in practice). */
const MAX_QL_ITERATIONS = 60;

/** Sturm bisection steps: the interval of doubles halves each step, so 1100 reach any spacing. */
const MAX_BISECTION_STEPS = 1100;

function checkShape(diag: ArrayLike<number>, off: ArrayLike<number>, name: string): void {
  if (diag.length < 1 || off.length !== diag.length - 1) {
    throw new RangeError(`${name}: off must have one entry less than diag, and diag one or more`);
  }
}

/**
 * All eigenvalues of the symmetric tridiagonal matrix `(diag, off)`, ascending.
 *
 * @param diag - Diagonal, length n ≥ 1
 * @param off - Sub-diagonal (equal to the super-diagonal), length n − 1
 * @returns The n eigenvalues in ascending order
 * @throws RangeError if the lengths do not fit
 * @throws Error if an eigenvalue does not converge
 */
export function symTridiagEigenvalues(diag: ArrayLike<number>, off: ArrayLike<number>): number[] {
  checkShape(diag, off, 'symTridiagEigenvalues');
  const n = diag.length;
  const d = Float64Array.from(diag);
  const e = new Float64Array(n);
  for (let i = 0; i < n - 1; i++) e[i] = off[i];
  for (let l = 0; l < n; l++) {
    let iterations = 0;
    let m: number;
    do {
      // Find a negligible off-diagonal entry to split the matrix.
      for (m = l; m < n - 1; m++) {
        const scale = Math.abs(d[m]) + Math.abs(d[m + 1]);
        if (Math.abs(e[m]) <= Number.EPSILON * scale) break;
      }
      if (m !== l) {
        if (iterations++ === MAX_QL_ITERATIONS) {
          throw new NumericError({
            reason: 'convergence',
            fn: 'symTridiagEigenvalues',
            message: 'symTridiagEigenvalues: the QL iteration did not converge',
          });
        }
        // Wilkinson shift from the leading 2 x 2 block.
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
            // A rotation underflowed: recover and split the matrix here.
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
        }
        if (r === 0 && i >= l) continue;
        d[l] -= p;
        e[l] = g;
        e[m] = 0;
      }
    } while (m !== l);
  }
  return Array.from(d).sort((a, b) => a - b);
}

/** The number of eigenvalues of `(diag, off)` below `x` (the negative pivots of the LDLᵀ sequence). */
function countBelow(
  diag: ArrayLike<number>,
  off2: Float64Array,
  x: number,
  pivmin: number
): number {
  let count = 0;
  let q = diag[0] - x;
  if (Math.abs(q) < pivmin) q = -pivmin;
  if (q < 0) count++;
  for (let i = 1; i < diag.length; i++) {
    q = diag[i] - x - off2[i - 1] / q;
    if (Math.abs(q) < pivmin) q = -pivmin;
    if (q < 0) count++;
  }
  return count;
}

/**
 * The `k`-th smallest eigenvalue (`k` from 0) of the symmetric tridiagonal matrix
 * `(diag, off)`, by Sturm-sequence bisection inside the Gershgorin interval. The result is
 * accurate to a few units in the last place of the largest entry of the matrix, so a small
 * eigenvalue of a matrix with large entries has a large relative error.
 *
 * @param diag - Diagonal, length n ≥ 1
 * @param off - Sub-diagonal (equal to the super-diagonal), length n − 1
 * @param k - Index of the eigenvalue, `0 <= k < n`
 * @returns The eigenvalue
 * @throws RangeError if the lengths do not fit, `k` is out of range, or an entry is not finite
 */
export function symTridiagEigenvalue(
  diag: ArrayLike<number>,
  off: ArrayLike<number>,
  k: number
): number {
  checkShape(diag, off, 'symTridiagEigenvalue');
  const n = diag.length;
  if (!Number.isInteger(k) || k < 0 || k >= n) {
    throw new RangeError(`symTridiagEigenvalue: k must be an integer in [0, ${n - 1}], got ${k}`);
  }
  const off2 = new Float64Array(n - 1);
  let lo = Infinity;
  let hi = -Infinity;
  let maxOff2 = 0;
  for (let i = 0; i < n; i++) {
    const left = i > 0 ? Math.abs(off[i - 1]) : 0;
    const right = i < n - 1 ? Math.abs(off[i]) : 0;
    lo = Math.min(lo, diag[i] - left - right);
    hi = Math.max(hi, diag[i] + left + right);
    if (i < n - 1) {
      off2[i] = off[i] * off[i];
      maxOff2 = Math.max(maxOff2, off2[i]);
    }
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || !Number.isFinite(maxOff2)) {
    throw new RangeError('symTridiagEigenvalue: every entry and its square must be finite');
  }
  const pivmin = Number.MIN_VALUE * 1e10 * Math.max(1, maxOff2);
  // Invariant: count(lo) <= k < count(hi), so the k-th eigenvalue lies in [lo, hi).
  hi += Math.max(Math.abs(hi), 1) * Number.EPSILON;
  for (let step = 0; step < MAX_BISECTION_STEPS; step++) {
    const mid = lo + (hi - lo) / 2;
    if (mid === lo || mid === hi) break;
    if (countBelow(diag, off2, mid, pivmin) > k) hi = mid;
    else lo = mid;
    if (hi - lo <= 2 * Number.EPSILON * Math.max(Math.abs(lo), Math.abs(hi))) break;
  }
  return lo + (hi - lo) / 2;
}

/** Inverse-iteration steps of {@link symTridiagEigenvector} (each one gains a factor 1e16 / gap). */
const INVERSE_ITERATIONS = 3;

/**
 * The unit eigenvector of the symmetric tridiagonal matrix `(diag, off)` for the eigenvalue
 * `lambda`, by inverse iteration: it solves `(T − λI) x = b` three times, each time scaling `x`
 * to a largest entry of 1. The LU factorisation of `T − λI` swaps rows (as LAPACK `dgttrf`
 * does) and replaces a pivot of size below `eps · norm` by that size, so the solve never divides
 * by zero. The start vector is a fixed pseudo-random sequence: a start vector of ones can be
 * orthogonal to the target. The sign of the result is not defined.
 *
 * The eigenvalue must be separated from the others by more than a few units in the last place
 * of the norm of the matrix, and `lambda` must be within that distance of it.
 *
 * @param diag - Diagonal, length n ≥ 1
 * @param off - Sub-diagonal (equal to the super-diagonal), length n − 1
 * @param lambda - The eigenvalue, for example from {@link symTridiagEigenvalue}
 * @returns The eigenvector with 2-norm 1
 * @throws RangeError if the lengths do not fit or an entry is not finite
 */
export function symTridiagEigenvector(
  diag: ArrayLike<number>,
  off: ArrayLike<number>,
  lambda: number
): Float64Array {
  checkShape(diag, off, 'symTridiagEigenvector');
  const n = diag.length;
  const x = new Float64Array(n);
  if (n === 1) {
    x[0] = 1;
    return x;
  }
  const d = new Float64Array(n);
  const du = new Float64Array(n - 1);
  const dl = new Float64Array(n - 1);
  const du2 = new Float64Array(n - 2);
  const swapped = new Uint8Array(n - 1);
  let norm = 0;
  for (let i = 0; i < n; i++) {
    d[i] = diag[i] - lambda;
    norm = Math.max(norm, Math.abs(diag[i]) + (i > 0 ? Math.abs(off[i - 1]) : 0));
    if (i < n - 1) {
      du[i] = off[i];
      dl[i] = off[i];
    }
  }
  if (!Number.isFinite(norm) || !Number.isFinite(lambda)) {
    throw new RangeError('symTridiagEigenvector: every entry and lambda must be finite');
  }
  const pivmin = Number.EPSILON * Math.max(norm, Math.abs(lambda), Number.MIN_VALUE * 1e10);
  // LU with row swaps (LAPACK dgttrf). The multipliers go to dl, the second super-diagonal to du2.
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(d[i]) >= Math.abs(dl[i])) {
      // A zero pivot has a zero dl[i] too, so there is nothing to eliminate.
      if (d[i] !== 0) {
        const fact = dl[i] / d[i];
        dl[i] = fact;
        d[i + 1] -= fact * du[i];
      }
    } else {
      const fact = d[i] / dl[i];
      d[i] = dl[i];
      dl[i] = fact;
      const temp = du[i];
      du[i] = d[i + 1];
      d[i + 1] = temp - fact * d[i + 1];
      if (i < n - 2) {
        du2[i] = du[i + 1];
        du[i + 1] = -fact * du[i + 1];
      }
      swapped[i] = 1;
    }
  }
  for (let i = 0; i < n; i++) if (Math.abs(d[i]) < pivmin) d[i] = pivmin;

  // Start vector: a linear congruential sequence in (-1, 1), the same on every call.
  let seed = 123456789;
  for (let i = 0; i < n; i++) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    x[i] = (seed / 4294967296) * 2 - 1 || 0.5;
  }
  for (let iter = 0; iter < INVERSE_ITERATIONS; iter++) {
    for (let i = 0; i < n - 1; i++) {
      if (swapped[i]) {
        const temp = x[i];
        x[i] = x[i + 1];
        x[i + 1] = temp - dl[i] * x[i];
      } else {
        x[i + 1] -= dl[i] * x[i];
      }
    }
    x[n - 1] /= d[n - 1];
    x[n - 2] = (x[n - 2] - du[n - 2] * x[n - 1]) / d[n - 2];
    for (let i = n - 3; i >= 0; i--) x[i] = (x[i] - du[i] * x[i + 1] - du2[i] * x[i + 2]) / d[i];
    let big = 0;
    for (let i = 0; i < n; i++) big = Math.max(big, Math.abs(x[i]));
    if (!Number.isFinite(big) || big === 0) {
      throw new NumericError({
        reason: 'convergence',
        fn: 'symTridiagEigenvector',
        message: 'symTridiagEigenvector: inverse iteration did not converge',
      });
    }
    for (let i = 0; i < n; i++) x[i] /= big;
  }
  let sum = 0;
  for (let i = 0; i < n; i++) sum += x[i] * x[i];
  const scale = 1 / Math.sqrt(sum);
  for (let i = 0; i < n; i++) x[i] *= scale;
  return x;
}
