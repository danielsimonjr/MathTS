/**
 * One-dimensional smoothing-spline engine after Dierckx (FITPACK `curfit`,
 * `parcur`, `percur` and `clocur`): automatic knot selection followed by the
 * search for the smoothing parameter.
 *
 * The engine works on `d` coordinates at the same time, so that functions
 * (`d = 1`) and parametric curves share it.
 *
 * Reference: P. Dierckx, "An algorithm for smoothing, differentiation and
 * integration of experimental data using spline functions", J. Comput. Appl.
 * Math. 1 (1975) 165-184, and "Curve and Surface Fitting with Splines", 1993.
 *
 * @internal
 */

import { evalBSplineBasisOrder } from '../splines-and-interpolation/knots.js';
import { BandTriangle, derivativeJumpRows, solveSmoothingParameter } from './banded-givens.js';

/** Relative tolerance on `fp = s` (a constant of FITPACK). @internal */
export const SMOOTHING_TOLERANCE = 0.001;
/** Limit on the iterations for the smoothing parameter (a constant of FITPACK). @internal */
export const SMOOTHING_MAX_ITERATIONS = 20;

/**
 * How the residual of an interval is shared after a knot splits it.
 *
 * - `'refit'`: fit again after each added knot (SciPy `generate_knots`)
 * - `'proportional'`: share the residual by the number of data points
 *   (FITPACK `fpknot`, used by `splrep` and `splprep`)
 *
 * @internal
 */
export type KnotResidualRule = 'refit' | 'proportional';

/** Validated input of the engine. @internal */
export interface SmoothingProblem {
  /** Caller name for the error texts. */
  readonly fnName: string;
  /** Non-decreasing parameter values. */
  readonly x: readonly number[];
  /** Coordinates, `d` arrays of the length of `x`. */
  readonly y: readonly (readonly number[])[];
  /** Point weights. */
  readonly w: readonly number[];
  /** Left end of the base interval. */
  readonly xb: number;
  /** Right end of the base interval. */
  readonly xe: number;
  /** Degree. */
  readonly k: number;
  /** Bound on the weighted sum of squared residuals. */
  readonly s: number;
  /** Largest number of knots. */
  readonly nest: number;
  /** Periodic (closed) spline. */
  readonly periodic: boolean;
  /** Rule for the residuals while knots are added. */
  readonly rule: KnotResidualRule;
}

/** Least-squares spline on given knots. @internal */
export interface LeastSquaresSpline {
  /** Triangularised observation matrix. */
  triangle: BandTriangle;
  /** Coefficients, `d` arrays of length `t.length - k - 1`. */
  c: number[][];
  /** Weighted squared residual of each point, summed over the coordinates. */
  residuals: number[];
  /** Weighted sum of squared residuals. */
  fp: number;
}

/** Result of the engine. @internal */
export interface SmoothingResult {
  t: number[];
  c: number[][];
  /** Weighted sum of squared residuals. */
  fp: number;
  /** FITPACK `ier`: `0`, `-1` interpolating, `-2` polynomial, `1` too few knots, `2`/`3` no root. */
  ier: number;
}

/** Nonzero basis functions at every point, kept for repeated residual evaluation. */
interface BasisRows {
  first: Int32Array;
  values: number[][];
}

function basisRows(t: readonly number[], k: number, x: readonly number[]): BasisRows {
  const first = new Int32Array(x.length);
  const values: number[][] = [];
  for (let i = 0; i < x.length; i++) {
    const b = evalBSplineBasisOrder(t, k + 1, x[i]);
    first[i] = b.span - k;
    values.push(b.values);
  }
  return { first, values };
}

function residualsOf(
  problem: SmoothingProblem,
  rows: BasisRows,
  c: readonly (readonly number[])[]
): { residuals: number[]; fp: number } {
  const { x, y, w, periodic } = problem;
  const count = periodic ? x.length - 1 : x.length;
  const residuals = new Array<number>(x.length).fill(0);
  let fp = 0;
  for (let i = 0; i < x.length; i++) {
    let acc = 0;
    const vals = rows.values[i];
    const j0 = rows.first[i];
    for (let d = 0; d < y.length; d++) {
      let v = 0;
      for (let q = 0; q < vals.length; q++) v += vals[q] * c[d][j0 + q];
      const r = w[i] * (v - y[d][i]);
      acc += r * r;
    }
    residuals[i] = acc;
    if (i < count) fp += acc;
  }
  return { residuals, fp };
}

/** Repeat the leading coefficients of a periodic spline at its end. */
function unwrap(c: number[][], length: number): number[][] {
  return c.map((col) => Array.from({ length }, (_, j) => col[j % col.length]));
}

/**
 * Weighted least-squares spline on the knots `t`.
 *
 * @param problem - Data
 * @param t - Full knot vector
 *
 * @internal
 */
export function leastSquaresSpline(problem: SmoothingProblem, t: readonly number[]): KnotStep {
  const { x, y, w, k, periodic, fnName } = problem;
  const total = t.length - k - 1;
  const unknowns = periodic ? total - k : total;
  const rows = basisRows(t, k, x);
  const triangle = new BandTriangle(unknowns, k + 1, y.length, periodic);
  const count = periodic ? x.length - 1 : x.length;
  const rhs = new Float64Array(y.length);
  // The rotations give the residual also when the system is almost singular.
  let fp = 0;
  for (let i = 0; i < count; i++) {
    for (let d = 0; d < y.length; d++) rhs[d] = y[d][i] * w[i];
    fp += triangle.addRow(rows.first[i], rows.values[i], w[i], rhs);
  }
  const solved = triangle.solve(fnName);
  const c = periodic ? unwrap(solved, total) : solved;
  const { residuals } = residualsOf(problem, rows, c);
  return { t: [...t], fit: { triangle, c, residuals, fp }, rows };
}

/** Knots of the interpolating spline (not-a-knot, or all data points when periodic). @internal */
export function interpolationKnots(x: readonly number[], k: number, periodic: boolean): number[] {
  const m = x.length;
  if (!periodic) {
    const inner: number[] = [];
    if (k % 2 === 1) {
      const half = (k + 1) / 2;
      for (let i = half; i < m - half; i++) inner.push(x[i]);
    } else {
      const half = k / 2;
      for (let i = half; i < m - 1 - half; i++) inner.push((x[i] + x[i + 1]) / 2);
    }
    return [
      ...new Array<number>(k + 1).fill(x[0]),
      ...inner,
      ...new Array<number>(k + 1).fill(x[m - 1]),
    ];
  }
  const inner: number[] = [];
  for (let i = 1; i < m - 1; i++) inner.push(k % 2 === 1 ? x[i] : (x[i] + x[i - 1]) / 2);
  return periodicKnots(inner, x[0], x[m - 1], k);
}

/**
 * Full knot vector of a periodic spline from its interior knots.
 *
 * @internal
 */
export function periodicKnots(inner: readonly number[], a: number, b: number, k: number): number[] {
  const n = inner.length + 2 * k + 2;
  const per = b - a;
  const t = new Array<number>(n).fill(0);
  for (let i = 0; i < inner.length; i++) t[k + 1 + i] = inner[i];
  t[k] = a;
  t[n - k - 1] = b;
  for (let j = 1; j <= k; j++) {
    t[k - j] = t[n - k - 1 - j] - per;
    t[n - k - 1 + j] = t[k + j] + per;
  }
  return t;
}

/** Full knot vector with `(k + 1)`-fold ends. @internal */
export function clampedKnots(inner: readonly number[], a: number, b: number, k: number): number[] {
  return [...new Array<number>(k + 1).fill(a), ...inner, ...new Array<number>(k + 1).fill(b)];
}

function fullKnots(problem: SmoothingProblem, inner: readonly number[]): number[] {
  const { xb, xe, k, periodic } = problem;
  return periodic ? periodicKnots(inner, xb, xe, k) : clampedKnots(inner, xb, xe, k);
}

/** A run of data points between two consecutive knots. @internal */
export interface KnotRun {
  /** Index of the first data point (it lies on the left knot, except at the start). */
  from: number;
  /** Index of the last data point. */
  to: number;
  /** Sum of the squared residuals; a point on a knot counts half on each side. */
  sum: number;
}

function splitRuns(
  x: readonly number[],
  inner: readonly number[],
  residuals: readonly number[]
): KnotRun[] {
  const runs: KnotRun[] = [];
  let sum = 0;
  let from = 0;
  let next = 0;
  for (let i = 0; i < x.length; i++) {
    sum += residuals[i];
    if (next < inner.length && x[i] >= inner[next]) {
      const half = residuals[i] / 2;
      runs.push({ from, to: i, sum: sum - half });
      sum = half;
      from = i;
      next++;
    }
  }
  runs.push({ from, to: x.length - 1, sum });
  return runs;
}

/**
 * Split the run with the largest residual at its middle data point (Dierckx
 * `fpknot`); returns the new knot, or `null` when no run has an interior point.
 *
 * @internal
 */
export function splitWorstRun(runs: KnotRun[], x: readonly number[]): number | null {
  let best = -1;
  for (let r = 0; r < runs.length; r++) {
    if (runs[r].to - runs[r].from > 1 && (best < 0 || runs[r].sum > runs[best].sum)) best = r;
  }
  if (best < 0) return null;
  const run = runs[best];
  const points = run.to - run.from - 1; // strictly inside the interval
  const half = Math.floor(points / 2) + 1;
  const at = run.from + half;
  runs.splice(
    best,
    1,
    { from: run.from, to: at, sum: (run.sum * (half - 1)) / points },
    { from: at, to: run.to, sum: (run.sum * (points - half)) / points }
  );
  return x[at];
}

/** One step of the knot selection. @internal */
export interface KnotStep {
  /** Full knot vector. */
  t: number[];
  /** Least-squares spline on `t`. */
  fit: LeastSquaresSpline;
  /** Basis rows of the fit. */
  rows: BasisRows;
}

/** Outcome of {@link selectKnots}. @internal */
export interface KnotSelection {
  /** Every knot vector that was tried, the last one is the selection. */
  sequence: number[][];
  /** The step that belongs to the last knot vector. */
  last: KnotStep;
  /** Residual of the polynomial (or, when periodic, constant) fit. */
  fp0: number;
  /** `0` residual at most `s`, `-1` interpolating, `-2` polynomial accepted, `1` knot limit reached. */
  ier: number;
  /** The least-squares spline already has a residual equal to `s` within the tolerance. */
  exact: boolean;
}

/**
 * Knot selection: add knots where the residual is largest until the
 * least-squares spline has a residual of at most `s`.
 *
 * @internal
 */
export function selectKnots(problem: SmoothingProblem): KnotSelection {
  const { x, k, s, nest, periodic, rule } = problem;
  const tol = s * SMOOTHING_TOLERANCE;
  const m = x.length;
  const nmin = 2 * (k + 1);
  const nmax = periodic ? m + 2 * k : m + k + 1;
  const sequence: number[][] = [];
  let inner: number[] = [];
  let t = fullKnots(problem, inner);
  let step = leastSquaresSpline(problem, t);
  sequence.push(t);
  const fp0 = step.fit.fp;
  let excess = fp0 - s;
  const done = (ier: number, exact = false): KnotSelection => ({
    sequence,
    last: step,
    fp0,
    ier,
    exact,
  });
  if (excess < tol || nmax === nmin) return done(-2, true);
  if (t.length >= nest) return done(1);

  let plus = 1;
  let fpold = fp0;
  if (periodic) {
    // FITPACK starts a closed curve with one interior knot in the middle.
    inner = [x[Math.floor((m + 1) / 2) - 1]];
    t = fullKnots(problem, inner);
    step = leastSquaresSpline(problem, t);
    sequence.length = 0;
    sequence.push(t);
    excess = step.fit.fp - s;
  }
  let first = !periodic;
  for (let iter = 0; iter <= m; iter++) {
    const fp = step.fit.fp;
    excess = fp - s;
    if (iter > 0 || periodic) {
      if (Math.abs(excess) < tol) return done(0, true);
      if (excess < 0) return done(0);
      if (t.length === nmax) return done(-1);
      if (t.length === nest) return done(1);
    }
    if (first) {
      plus = 1;
      first = false;
    } else {
      const delta = fpold - fp;
      const guess = delta > tol ? Math.trunc((plus * excess) / delta) : plus * 2;
      plus = Math.min(plus * 2, Math.max(guess, Math.floor(plus / 2), 1));
    }
    fpold = fp;
    let residuals = step.fit.residuals;
    let runs = splitRuns(x, inner, residuals);
    // Between two insertions SciPy keeps the outer knots of a closed curve from the
    // previous step. The trial fits here do the same, so that the knots agree.
    let trial = t;
    for (let j = 0; j < plus; j++) {
      const knot = splitWorstRun(runs, x);
      if (knot === null) return done(1);
      inner.push(knot);
      inner.sort((a, b) => a - b);
      const size = inner.length + nmin;
      if (size === nmax) {
        const full = interpolationKnots(x, k, periodic);
        inner = full.slice(k + 1, full.length - k - 1);
        break;
      }
      if (size === nest) break;
      if (rule === 'refit' && j < plus - 1) {
        trial = [...trial, knot].sort((a, b) => a - b);
        residuals = leastSquaresSpline(problem, trial).fit.residuals;
        runs = splitRuns(x, inner, residuals);
      }
    }
    t = fullKnots(problem, inner);
    step = leastSquaresSpline(problem, t);
    sequence.push(t);
  }
  return done(0);
}

/**
 * Smoothing spline on fixed knots with a residual equal to `s` (part 2 of the
 * Dierckx algorithm). The jumps of the `k`-th derivative at the interior knots
 * are damped with weight `1/p`, and `p` is found by rational interpolation.
 *
 * @param problem - Data
 * @param step - Knots and their least-squares fit
 * @param fp0 - Residual without interior knots
 *
 * @internal
 */
export function smoothOnKnots(
  problem: SmoothingProblem,
  step: KnotStep,
  fp0: number
): SmoothingResult {
  const { k, s, periodic, fnName } = problem;
  const { t, fit, rows } = step;
  const total = t.length - k - 1;
  const jumps = derivativeJumpRows(t, k);
  const wide = fit.triangle.widen(k + 2);
  let c = fit.c;
  let fp = fit.fp;
  const evaluate = (p: number): number => {
    const tri = wide.widen(k + 2);
    for (let r = 0; r < jumps.length; r++) tri.addRow(r, jumps[r], 1 / p, null);
    const solved = tri.solve(fnName);
    c = periodic ? unwrap(solved, total) : solved;
    fp = residualsOf(problem, rows, c).fp;
    return fp - s;
  };
  const p0 = fit.triangle.unknowns / fit.triangle.diagonalSum();
  const root = solveSmoothingParameter(
    evaluate,
    p0,
    fp0 - s,
    fit.fp - s,
    s * SMOOTHING_TOLERANCE,
    SMOOTHING_MAX_ITERATIONS
  );
  return { t: [...t], c, fp, ier: root.status };
}

/**
 * Complete algorithm: knot selection, then smoothing.
 *
 * @internal
 */
export function fitSmoothingSpline(problem: SmoothingProblem): SmoothingResult {
  const selection = selectKnots(problem);
  const { t, fit } = selection.last;
  if (selection.ier !== 0 || selection.exact) {
    return { t: [...t], c: fit.c, fp: fit.fp, ier: selection.ier };
  }
  return smoothOnKnots(problem, selection.last, selection.fp0);
}

/**
 * Smoothing or interpolating spline with the knot limits of SciPy's
 * `UnivariateSpline`: the first search has room for half as many knots as data
 * points, and a second one with the full number follows when they do not suffice.
 *
 * @param problem - Data; `nest` is ignored
 * @param limit - Knot limit that an earlier fit of the same data has reached
 * @returns The spline, and in `nest` the knot limit for the next fit
 *
 * @internal
 */
export function fitUnivariateSpline(
  problem: SmoothingProblem,
  limit: number | undefined
): SmoothingResult & { nest: number } {
  const { x, k, s, xb, xe } = problem;
  const full = Math.max(x.length + k + 1, 2 * k + 3);
  if (s === 0) {
    const plain = interpolationKnots(x, k, false);
    const t = clampedKnots(plain.slice(k + 1, plain.length - k - 1), xb, xe, k);
    const { fit } = leastSquaresSpline(problem, t);
    return { t, c: fit.c, fp: fit.fp, ier: -1, nest: full };
  }
  const nest = limit ?? Math.max(Math.floor(x.length / 2), 2 * (k + 1));
  const fit = fitSmoothingSpline({ ...problem, nest });
  if (fit.ier !== 1 || nest >= full) return { ...fit, nest };
  return { ...fitSmoothingSpline({ ...problem, nest: full }), nest: full };
}
