/**
 * Smoothing spline of degree `2 m - 1` in the sense of Schoenberg and Reinsch: the
 * function with the smallest integral of `(D^m f)^2` among all functions whose
 * weighted sum of squared residuals is at most a given bound.
 *
 * The minimiser is a natural spline with knots at the data sites. Its `m`-th
 * derivative is a combination `sum_j u_j B_j` of B-splines of order `m`. With the
 * Gram matrix `R` of these B-splines and the scaled divided differences `Q'`, the
 * values are `a = y - lam W^-1 Q u`, where `(R + lam Q' W^-1 Q) u = Q' y`. The
 * residual grows with `lam`, and `lam` is the root of `residual = bound`.
 *
 * References: C. H. Reinsch, "Smoothing by spline functions", Numer. Math. 10
 * (1967) 177-183; C. de Boor, "A Practical Guide to Splines", chapter XIV.
 *
 * @internal
 */

import { solveBandedPivoted } from '../splines-and-interpolation/helpers.js';
import { evalBSplineBasisOrder } from '../splines-and-interpolation/knots.js';
import { BandTriangle } from './banded-givens.js';
import { clampedKnots } from './smoothing-core.js';

/** Three-point Gauss-Legendre rule on `[-1, 1]` (nodes `0` and `+-sqrt(0.6)`), exact for products of quadratic pieces. */
const GAUSS_NODES = [-0.7745966692414834, 0, 0.7745966692414834];
const GAUSS_WEIGHTS = [5 / 9, 8 / 9, 5 / 9];
/** Relative tolerance on the residual. */
const RESIDUAL_TOLERANCE = 1e-12;

/** Result of {@link variationalSpline}. @internal */
export interface VariationalSpline {
  /** Knots of the spline of degree `2 m - 1`, with `2 m`-fold ends. */
  t: number[];
  /** B-spline coefficients. */
  c: number[];
  /** Values at the data sites. */
  values: number[];
  /** `rho` such that the spline minimises `rho E(f) + integral (D^m f)^2`. */
  rho: number;
}

/** Row `j` of `Q'`: `(m - 1)! (x[j + m] - x[j])` times the divided difference on `m + 1` sites. */
function differenceRow(x: readonly number[], j: number, m: number): number[] {
  const factor = (m === 3 ? 2 : 1) * (x[j + m] - x[j]);
  return Array.from({ length: m + 1 }, (_, i) => {
    let p = 1;
    for (let q = 0; q <= m; q++) if (q !== i) p *= x[j + i] - x[j + q];
    return factor / p;
  });
}

/** Gram matrix of the interior B-splines of order `m`, rows `[i][j - i]`, `j - i < m`. */
function gramMatrix(x: readonly number[], m: number): number[][] {
  const n = x.length;
  const size = n - m;
  const t = clampedKnots(x.slice(1, -1), x[0], x[n - 1], m - 1);
  const out = Array.from({ length: size }, () => new Array<number>(m).fill(0));
  for (let e = 0; e + 1 < n; e++) {
    const half = (x[e + 1] - x[e]) / 2;
    GAUSS_NODES.forEach((node, g) => {
      const { values } = evalBSplineBasisOrder(t, m, x[e] + half * (1 + node));
      // Function q of this interval is the interior B-spline e + q - (m - 1).
      for (let q = 0; q < m; q++) {
        const i = e + q - m + 1;
        if (i < 0 || i >= size) continue;
        for (let r = q; r < m && i + r - q < size; r++) {
          out[i][r - q] += half * GAUSS_WEIGHTS[g] * values[q] * values[r];
        }
      }
    });
  }
  return out;
}

/** Weighted least-squares polynomial of degree `m - 1`: values and residual. */
function polynomialFit(
  x: readonly number[],
  y: readonly number[],
  w: readonly number[],
  m: number,
  fnName: string
): { values: number[]; residual: number } {
  const n = x.length;
  const t = clampedKnots([], x[0], x[n - 1], m - 1);
  const triangle = new BandTriangle(m, m, 1);
  const rows = x.map((v) => evalBSplineBasisOrder(t, m, v).values);
  rows.forEach((row, i) => triangle.addRow(0, row, Math.sqrt(w[i]), [Math.sqrt(w[i]) * y[i]]));
  const c = triangle.solve(fnName)[0];
  const values = rows.map((row) => row.reduce((acc, b, q) => acc + b * c[q], 0));
  let residual = 0;
  values.forEach((v, i) => {
    residual += w[i] * (y[i] - v) ** 2;
  });
  return { values, residual };
}

/** B-spline coefficients of the natural spline of degree `2 m - 1` through `(x, a)`. */
function naturalInterpolant(
  x: readonly number[],
  a: readonly number[],
  m: number,
  fnName: string
): { t: number[]; c: number[] } {
  const n = x.length;
  const k = 2 * m - 1;
  const t = clampedKnots(x.slice(1, -1), x[0], x[n - 1], k);
  const size = n + k - 1;
  const rows: { first: number; values: readonly number[] }[] = [];
  const rhs: number[] = [];
  const valueRow = (i: number): void => {
    const b = evalBSplineBasisOrder(t, k + 1, x[i]);
    rows.push({ first: b.span - k, values: b.values });
    rhs.push(a[i]);
  };
  // The derivatives of order m .. 2 m - 2 vanish at both ends.
  const endRows = (atStart: boolean): void => {
    const orders = Array.from({ length: m - 1 }, (_, q) => m + q);
    for (const order of atStart ? orders : orders.reverse()) {
      rows.push({
        first: atStart ? 0 : size - order - 1,
        values: endDerivative(t, k, order, atStart),
      });
      rhs.push(0);
    }
  };
  valueRow(0);
  endRows(true);
  for (let i = 1; i < n - 1; i++) valueRow(i);
  endRows(false);
  valueRow(n - 1);
  const entry = (i: number, j: number): number => {
    const q = j - rows[i].first;
    return q >= 0 && q < rows[i].values.length ? rows[i].values[q] : 0;
  };
  return { t, c: solveBandedPivoted(size, k, k, entry, rhs, fnName) };
}

/**
 * Derivative of the given order at an end point as a combination of the
 * `order + 1` outer coefficients, up to a common factor (the right side is zero).
 */
function endDerivative(t: readonly number[], k: number, order: number, atStart: boolean): number[] {
  const last = t.length - 1;
  const knot = atStart ? (i: number): number => t[i] : (i: number): number => -t[last - i];
  let row: number[][] = Array.from({ length: order + 1 }, (_, i) =>
    Array.from({ length: order + 1 }, (_, j) => (i === j ? 1 : 0))
  );
  for (let d = 1; d <= order; d++) {
    row = row.slice(1).map((next, i) => {
      const width = knot(i + k + 1) - knot(i + d);
      return next.map((v, j) => (v - row[i][j]) / width);
    });
  }
  const size = Math.max(...row[0].map(Math.abs));
  const scaled = row[0].map((v) => v / size);
  return atStart ? scaled : scaled.reverse();
}

/**
 * Smoothing spline with a weighted residual `sum(w (y - f(x))^2)` equal to `bound`.
 *
 * @param x - Strictly increasing sites, more than `m`
 * @param y - Values
 * @param w - Positive weights
 * @param m - Order of the derivative in the roughness, `1`, `2` or `3`
 * @param goal - `{ bound }` for a given residual, or `{ rho }` for a given smoothing parameter
 * @param fnName - Caller name for the error texts
 *
 * @internal
 */
export function variationalSpline(
  x: readonly number[],
  y: readonly number[],
  w: readonly number[],
  m: 1 | 2 | 3,
  goal: { readonly bound: number } | { readonly rho: number },
  fnName: string
): VariationalSpline {
  const n = x.length;
  const finish = (values: number[], rho: number): VariationalSpline => ({
    ...naturalInterpolant(x, values, m, fnName),
    values,
    rho,
  });
  if ('bound' in goal ? goal.bound === 0 : goal.rho === Infinity) return finish([...y], Infinity);
  const polynomial = polynomialFit(x, y, w, m, fnName);
  if ('bound' in goal ? polynomial.residual <= goal.bound : goal.rho === 0) {
    return finish(polynomial.values, 0);
  }

  const size = n - m;
  const Q = Array.from({ length: size }, (_, j) => differenceRow(x, j, m));
  const R = gramMatrix(x, m);
  // Upper bands of Q' W^-1 Q.
  const S = Q.map((row, i) =>
    Array.from({ length: m + 1 }, (_, q) => {
      if (i + q >= size) return 0;
      let acc = 0;
      for (let r = q; r <= m; r++) acc += (row[r] * Q[i + q][r - q]) / w[i + r];
      return acc;
    })
  );
  const rhs = Q.map((row, j) => row.reduce((acc, v, q) => acc + v * y[j + q], 0));
  const solveFor = (lam: number): { values: number[]; residual: number } => {
    // Divided by 1 + lam, the system stays bounded for a small and for a large lam.
    const share = lam / (1 + lam);
    const entry = (i: number, j: number): number => {
      const q = Math.abs(j - i);
      const row = Math.min(i, j);
      return (q < m ? (1 - share) * R[row][q] : 0) + (q <= m ? share * S[row][q] : 0);
    };
    const u = solveBandedPivoted(size, m, m, entry, rhs, fnName);
    const step = new Array<number>(n).fill(0);
    Q.forEach((row, j) => row.forEach((v, q) => (step[j + q] += share * v * u[j])));
    let residual = 0;
    const values = y.map((v, i) => {
      residual += step[i] ** 2 / w[i];
      return v - step[i] / w[i];
    });
    return { values, residual };
  };
  if ('rho' in goal) return finish(solveFor(1 / goal.rho).values, goal.rho);

  // The residual increases with lam from 0 to that of the polynomial; the search is in log(lam).
  const { bound } = goal;
  const trace = (rows: readonly number[][]): number => rows.reduce((acc, row) => acc + row[0], 0);
  const f = (z: number): number => Math.log(solveFor(Math.exp(z)).residual / bound);
  let lo = Math.log(trace(R) / trace(S));
  let hi = lo;
  let flo = f(lo);
  let fhi = flo;
  while (flo > 0) {
    [hi, fhi] = [lo, flo];
    lo -= 2;
    flo = f(lo);
  }
  while (fhi < 0) {
    [lo, flo] = [hi, fhi];
    hi += 2;
    // Close to the polynomial, rounding can hide the last part of the residual.
    if (hi > 600) return finish(polynomial.values, 0);
    fhi = f(hi);
  }
  let z = hi;
  for (let iter = 0; iter < 200 && hi - lo > 1e-15 * Math.max(1, Math.abs(lo)); iter++) {
    // Regula falsi, with a bisection in every third step.
    z = iter % 3 === 2 || fhi === flo ? (lo + hi) / 2 : lo - (flo * (hi - lo)) / (fhi - flo);
    const fz = f(z);
    if (Math.abs(fz) <= RESIDUAL_TOLERANCE) break;
    if (fz < 0) [lo, flo] = [z, fz];
    else [hi, fhi] = [z, fz];
  }
  return finish(solveFor(Math.exp(z)).values, Math.exp(-z));
}
