/**
 * Natural cubic smoothing spline with generalised cross-validation.
 *
 * The natural splines with knots at the data sites have a basis of cubic
 * B-splines whose first and last two members are combined, so that the second
 * derivative vanishes at both ends. The normal equations are
 * `(X + lam W^-1 E) c = y` with two five-banded matrices.
 *
 * References: H. Woltring, "A Fortran package for generalized, cross-validatory
 * spline smoothing and differentiation", Adv. Eng. Software 8 (1986) 104-113;
 * M. F. Hutchinson and F. R. de Hoog, "Smoothing noisy data with spline
 * functions", Numer. Math. 47 (1985) 99-106 (the trace of the influence matrix).
 *
 * @internal
 */

import { minimizeScalar } from '../optimizers/minimize-scalar.js';
import { solveBandedPivoted } from '../splines-and-interpolation/helpers.js';
import { evalBSplineBasisOrder } from '../splines-and-interpolation/knots.js';

/** Square matrix with two sub- and two superdiagonals, rows `[i][j - i + 2]`. */
type FiveBand = Float64Array[];

function at(a: FiveBand, i: number, j: number): number {
  const q = j - i + 2;
  return q >= 0 && q < 5 ? a[i][q] : 0;
}

/** Coefficients of the divided difference on the sites `x[lo .. hi)`. */
function dividedDifferenceWeights(x: readonly number[], lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let i = lo; i < hi; i++) {
    let p = 1;
    for (let q = lo; q < hi; q++) if (q !== i) p *= x[i] - x[q];
    out.push(1 / p);
  }
  return out;
}

/** Collocation matrix of the natural spline basis at the data sites. */
function naturalCollocation(x: readonly number[], t: readonly number[]): FiveBand {
  const n = x.length;
  const band: FiveBand = Array.from({ length: n }, () => new Float64Array(5));
  // Value of the full basis function `col` at x[i].
  const basis = (i: number, col: number): number => {
    const { span, values } = evalBSplineBasisOrder(t, 4, x[i]);
    const q = col - (span - 3);
    return q >= 0 && q < 4 ? values[q] : 0;
  };
  const last = n + 1; // index of the last full basis function
  // Interior functions: natural function j is the full function j + 1 for 2 <= j <= n - 3.
  for (let j = 2; j <= n - 3; j++) {
    for (let i = j - 1; i <= j + 1; i++) band[i][j - i + 2] = basis(i, j + 1);
  }
  // First two functions: combinations whose second derivative vanishes at x[0].
  band[0][2] = (x[2] + x[1] - 2 * x[0]) * basis(0, 0);
  band[1][1] = (x[2] - x[0]) * basis(1, 1);
  band[0][3] = basis(0, 0);
  band[1][2] = basis(1, 1) + basis(1, 2);
  band[2][1] = basis(2, 2);
  // Last two functions, mirrored.
  band[n - 3][3] = basis(n - 3, last - 2);
  band[n - 2][2] = basis(n - 2, last - 2) + basis(n - 2, last - 1);
  band[n - 1][1] = basis(n - 1, last);
  band[n - 2][3] = (x[n - 1] - x[n - 3]) * basis(n - 2, last - 1);
  band[n - 1][2] = (2 * x[n - 1] - x[n - 2] - x[n - 3]) * basis(n - 1, last);
  return band;
}

/** `W^-1 E`: the penalty matrix of the natural basis. */
function penaltyMatrix(x: readonly number[], w: readonly number[]): FiveBand {
  const n = x.length;
  const band: FiveBand = Array.from({ length: n }, () => new Float64Array(5));
  const put = (j: number, lo: number, hi: number, factor: number): void => {
    const d = dividedDifferenceWeights(x, lo, hi);
    for (let i = lo; i < hi; i++) band[i][j - i + 2] = (6 * factor * d[i - lo]) / w[i];
  };
  put(0, 0, 3, 1);
  put(1, 0, 4, 1);
  for (let j = 2; j < n - 2; j++) put(j, j - 2, j + 3, x[j + 2] - x[j - 2]);
  put(n - 2, n - 4, n, -1);
  put(n - 1, n - 3, n, 1);
  return band;
}

/** Upper bands of the symmetric product `A^T W B`, rows `[i][j - i]`, `j - i <= 3`. */
function symmetricProduct(a: FiveBand, w: readonly number[], b: FiveBand): Float64Array[] {
  const n = a.length;
  const out: Float64Array[] = [];
  for (let i = 0; i < n; i++) {
    const row = new Float64Array(4);
    for (let q = 0; q < 4 && i + q < n; q++) {
      const j = i + q;
      let acc = 0;
      for (let r = Math.max(0, j - 2); r <= Math.min(n - 1, i + 2); r++) {
        acc += at(a, r, i) * w[r] * at(b, r, j);
      }
      row[q] = acc;
    }
    out.push(row);
  }
  return out;
}

/**
 * Trace of `A^-1 B` for symmetric matrices with three superdiagonals, `A`
 * positive definite. Only the central bands of the inverse are formed.
 */
function traceOfQuotient(a: readonly Float64Array[], b: readonly Float64Array[]): number {
  const n = a.length;
  // A = U^T D U with a unit upper triangle U.
  const d = new Float64Array(n);
  const u: Float64Array[] = a.map(() => new Float64Array(4));
  for (let i = 0; i < n; i++) {
    let diag = a[i][0];
    for (let r = Math.max(0, i - 3); r < i; r++) diag -= u[r][i - r] ** 2 * d[r];
    if (!(diag > 0)) {
      throw new RangeError('make_smoothing_spline: the smoothing problem is ill-conditioned');
    }
    d[i] = diag;
    for (let q = 1; q < 4 && i + q < n; q++) {
      let acc = a[i][q];
      for (let r = Math.max(0, i + q - 3); r < i; r++) acc -= u[r][i - r] * u[r][i + q - r] * d[r];
      u[i][q] = acc / diag;
    }
  }
  const inv: Float64Array[] = a.map(() => new Float64Array(4));
  const entry = (i: number, j: number): number => (i <= j ? inv[i][j - i] : inv[j][i - j]);
  let trace = 0;
  for (let i = n - 1; i >= 0; i--) {
    const reach = Math.min(3, n - 1 - i);
    for (let q = reach; q >= 1; q--) {
      let acc = 0;
      for (let r = 1; r <= reach; r++) acc -= u[i][r] * entry(i + r, i + q);
      inv[i][q] = acc;
    }
    let acc = 1 / d[i];
    for (let r = 1; r <= reach; r++) acc -= u[i][r] * inv[i][r];
    inv[i][0] = acc;
    trace += acc * b[i][0];
    for (let q = 1; q <= reach; q++) trace += 2 * inv[i][q] * b[i][q];
  }
  return trace;
}

/**
 * Knots and B-spline coefficients of the natural cubic smoothing spline.
 *
 * @param x - Strictly increasing sites, at least 5
 * @param y - Values
 * @param w - Positive weights
 * @param lam - Regularisation parameter, or `undefined` for the GCV choice
 *
 * @internal
 */
export function smoothingSplineCoefficients(
  x: readonly number[],
  y: readonly number[],
  w: readonly number[],
  lam: number | undefined
): { t: number[]; c: number[]; lam: number } {
  const n = x.length;
  const t = [x[0], x[0], x[0], ...x, x[n - 1], x[n - 1], x[n - 1]];
  const X = naturalCollocation(x, t);
  const E = penaltyMatrix(x, w);
  const solveFor = (value: number): number[] =>
    solveBandedPivoted(
      n,
      2,
      2,
      (i, j) => at(X, i, j) + value * at(E, i, j),
      y,
      'make_smoothing_spline'
    );
  let chosen = lam;
  if (chosen === undefined) {
    const xwx = symmetricProduct(X, w, X);
    const xwe = symmetricProduct(X, w, E);
    const gcv = (value: number): number => {
      const c = solveFor(value);
      let rss = 0;
      for (let i = 0; i < n; i++) {
        let r = 0;
        for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) r += at(E, i, j) * c[j];
        rss += (value * r) ** 2;
      }
      const lhs = xwx.map((row, i) => row.map((v, q) => v + value * xwe[i][q]));
      return rss / n / (1 - traceOfQuotient(lhs, xwx) / n) ** 2;
    };
    chosen = minimizeScalar(gcv, { bracket: [0, n], tol: 1e-10, maxIter: 500 }).x;
  }
  const c = solveFor(chosen);
  const first = c[0];
  const second = c[1];
  const last = c[n - 1];
  const beforeLast = c[n - 2];
  return {
    t,
    c: [
      first * (x[2] + x[1] - 2 * x[0]) + second,
      first * (x[2] - x[0]) + second,
      ...c.slice(1, n - 1),
      last * (x[n - 1] - x[n - 3]) + beforeLast,
      last * (2 * x[n - 1] - x[n - 2] - x[n - 3]) + beforeLast,
    ],
    lam: chosen,
  };
}
