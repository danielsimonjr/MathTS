/**
 * Smoothing splines and spline curves with SciPy names: `generate_knots`,
 * `make_splrep`, `make_splprep`, `splprep`, `make_lsq_spline` and
 * `make_smoothing_spline`.
 */

import {
  assertFiniteArray,
  assertNonDecreasing,
  assertStrictIncreasing,
  isNestedSequence,
  isNumericSequence,
  toNumericArray,
  type SplineVectorInput,
} from '../splines-and-interpolation/helpers.js';
import {
  BSpline,
  make_interp_spline,
  type TckInput,
} from '../splines-and-interpolation/bspline-ops.js';
import { smoothingSplineCoefficients } from './gcv-spline.js';
import { checkSplineKnots } from './knot-checks.js';
import {
  clampedKnots,
  fitSmoothingSpline,
  interpolationKnots,
  leastSquaresSpline,
  periodicKnots,
  selectKnots,
  smoothOnKnots,
  type SmoothingProblem,
  type SmoothingResult,
} from './smoothing-core.js';

/** Boundary behaviour of `generate_knots`, `make_splrep` and `make_splprep`. */
export type SmoothingBoundary = 'not-a-knot' | 'periodic';

/** Options for {@link generate_knots}. */
export interface GenerateKnotsOptions {
  /** Non-negative weights (default all `1`). The residual of point `i` is `w[i] * (y[i] - g(x[i]))`. */
  w?: SplineVectorInput;
  /** Left end of the base interval (default `x[0]`). */
  xb?: number;
  /** Right end of the base interval (default the last `x`). */
  xe?: number;
  /** Spline degree (default `3`). */
  k?: number;
  /** Bound on the weighted sum of squared residuals (default `0`: interpolation). */
  s?: number;
  /** Largest number of knots (default `x.length + k + 1`, or `x.length + 2 k` when periodic). */
  nest?: number;
  /** `'periodic'` for a closed spline (default `'not-a-knot'`). */
  bc_type?: SmoothingBoundary | null;
}

/** Options for {@link make_splrep}. */
export interface MakeSplrepOptions extends GenerateKnotsOptions {
  /** Full knot vector; the default is the last vector of {@link generate_knots}. */
  t?: SplineVectorInput;
}

/** Options for {@link make_splprep}. */
export interface MakeSplprepOptions {
  /** Non-negative weights (default all `1`). */
  w?: SplineVectorInput;
  /** Parameter values (default the normalised cumulative chord length). */
  u?: SplineVectorInput;
  /** Left end of the parameter interval (default `u[0]`). */
  ub?: number;
  /** Right end of the parameter interval (default the last `u`). */
  ue?: number;
  /** Spline degree (default `3`). */
  k?: number;
  /** Bound on the weighted sum of squared distances (default `0`: interpolation). */
  s?: number;
  /** Full knot vector. */
  t?: SplineVectorInput;
  /** Largest number of knots. */
  nest?: number;
  /** `'periodic'` for a closed curve. */
  bc_type?: SmoothingBoundary | null;
}

/** Parametric spline curve with common knots (SciPy represents it as a `BSpline` with vector coefficients). */
export class BSplineCurve {
  /** Component splines, one per coordinate. */
  public readonly components: readonly BSpline[];

  /**
   * Create the curve from knots and coefficients.
   *
   * @param t - Knot vector shared by the coordinates
   * @param c - Coefficients, one array per coordinate
   * @param k - Degree
   * @param periodic - Evaluate periodically outside the base interval
   */
  public constructor(
    t: SplineVectorInput,
    c: readonly SplineVectorInput[],
    k: number,
    periodic = false
  ) {
    if (!Array.isArray(c) || c.length === 0) {
      throw new TypeError('BSplineCurve: c must be a non-empty array of coefficient arrays');
    }
    this.components = c.map((col) => new BSpline(t, col, k, periodic ? 'periodic' : true));
  }

  /** Knot vector. */
  public get t(): number[] {
    return [...this.components[0].t];
  }

  /** Coefficients, one array per coordinate. */
  public get c(): number[][] {
    return this.components.map((s) => [...s.c]);
  }

  /** Degree. */
  public get k(): number {
    return this.components[0].k;
  }

  /**
   * Point on the curve, or the `nu`-th derivative with respect to the parameter.
   *
   * @param u - Parameter value, or an array of values
   * @param nu - Derivative order (default `0`)
   * @returns The point `[x, y, ...]`; for an array input one such point per value
   */
  public evaluate(u: number, nu?: number): number[];
  public evaluate(u: SplineVectorInput, nu?: number): number[][];
  public evaluate(u: number | SplineVectorInput, nu = 0): number[] | number[][] {
    if (typeof u === 'number') return this.components.map((s) => s.evaluate(u, nu));
    const us = toNumericArray('BSplineCurve.evaluate', u, 'u');
    const cols = this.components.map((s) => s.evaluate(us, nu));
    return us.map((_, i) => cols.map((col) => col[i]));
  }
}

/** Result of {@link make_splprep}. */
export interface MakeSplprepResult {
  /** The fitted curve. */
  spl: BSplineCurve;
  /** Parameter values of the data points. */
  u: number[];
}

function checkDegree(fnName: string, k: number, lo: number, hi = Infinity): void {
  if (!Number.isInteger(k) || k < lo || k > hi) {
    throw new RangeError(
      `${fnName}: degree k must be an integer ${hi === Infinity ? `>= ${lo}` : `in [${lo}, ${hi}]`}`
    );
  }
}

function checkSmoothing(fnName: string, s: number): void {
  if (typeof s !== 'number' || !Number.isFinite(s) || s < 0) {
    throw new RangeError(`${fnName}: s must be a finite non-negative number`);
  }
}

function boundaryIsPeriodic(fnName: string, bc: SmoothingBoundary | null | undefined): boolean {
  if (bc === undefined || bc === null || bc === 'not-a-knot') return false;
  if (bc === 'periodic') return true;
  throw new RangeError(`${fnName}: bc_type must be 'not-a-knot' or 'periodic'`);
}

/** Read weights, default all ones. */
function readWeights(
  fnName: string,
  w: SplineVectorInput | undefined,
  m: number,
  positive: boolean
): number[] {
  if (w === undefined) return new Array<number>(m).fill(1);
  const ws = toNumericArray(fnName, w, 'w');
  if (ws.length !== m) throw new RangeError(`${fnName}: w must have the length of the data`);
  let sum = 0;
  for (const v of ws) {
    if (!Number.isFinite(v) || v < 0 || (positive && v === 0)) {
      throw new RangeError(
        `${fnName}: weights must be finite and ${positive ? 'positive' : 'non-negative'}`
      );
    }
    sum += v;
  }
  if (sum === 0) throw new RangeError(`${fnName}: all weights are zero`);
  return ws;
}

/** Read a list of coordinate arrays of equal length. */
function readCoordinates(fnName: string, x: readonly SplineVectorInput[]): number[][] {
  if (!Array.isArray(x) || x.length === 0 || !x.every((v) => isNumericSequence(v))) {
    throw new TypeError(`${fnName}: x must be a non-empty array of coordinate arrays`);
  }
  const cols = x.map((v, i) => toNumericArray(fnName, v, `x[${i}]`));
  for (const col of cols) {
    if (col.length !== cols[0].length) {
      throw new RangeError(`${fnName}: all coordinate arrays must have the same length`);
    }
    assertFiniteArray(fnName, col, 'x');
  }
  return cols;
}

/** Normalised cumulative chord length of a curve through the given points. */
function chordParameters(fnName: string, cols: readonly (readonly number[])[]): number[] {
  const m = cols[0].length;
  const u = [0];
  for (let i = 1; i < m; i++) {
    let d2 = 0;
    for (const col of cols) d2 += (col[i] - col[i - 1]) ** 2;
    u.push(u[i - 1] + Math.sqrt(d2));
  }
  const total = u[m - 1];
  if (!(total > 0)) throw new RangeError(`${fnName}: all data points coincide`);
  const out = u.map((v) => v / total);
  out[m - 1] = 1;
  return out;
}

/** Common validation of the smoothing functions. */
function smoothingProblem(
  fnName: string,
  x: SplineVectorInput,
  cols: readonly (readonly number[])[],
  o: {
    w?: SplineVectorInput;
    xb?: number;
    xe?: number;
    k: number;
    s: number;
    nest?: number;
    periodic: boolean;
    rule: SmoothingProblem['rule'];
    positiveWeights: boolean;
  }
): SmoothingProblem {
  const xs = toNumericArray(fnName, x, 'x');
  const m = xs.length;
  const { k, periodic } = o;
  assertNonDecreasing(fnName, xs, periodic ? 2 : k + 1, 'x');
  assertFiniteArray(fnName, xs, 'x');
  for (const col of cols) {
    if (col.length !== m) {
      throw new RangeError(`${fnName}: the coordinates and the data must have the same length`);
    }
    assertFiniteArray(fnName, col, 'y');
    if (periodic && Math.abs(col[0] - col[m - 1]) > 1e-15 + 1e-5 * Math.abs(col[m - 1])) {
      throw new RangeError(
        `${fnName}: the first and the last point must agree for a periodic spline`
      );
    }
  }
  const xb = o.xb ?? xs[0];
  const xe = o.xe ?? xs[m - 1];
  if (!(xb <= xs[0]) || !(xe >= xs[m - 1]) || !(xb < xe)) {
    throw new RangeError(`${fnName}: the base interval must contain the data`);
  }
  if (periodic && (xb !== xs[0] || xe !== xs[m - 1])) {
    throw new RangeError(`${fnName}: a periodic spline has the data range as its period`);
  }
  const limit = Math.max(periodic ? m + 2 * k : m + k + 1, 2 * k + 3);
  const nest = o.nest ?? limit;
  if (!Number.isInteger(nest) || nest < 2 * (k + 1)) {
    throw new RangeError(`${fnName}: nest must be an integer >= ${2 * (k + 1)}`);
  }
  return {
    fnName,
    x: xs,
    y: cols,
    w: readWeights(fnName, o.w, m, o.positiveWeights),
    xb,
    xe,
    k,
    s: o.s,
    nest,
    periodic,
    rule: o.rule,
  };
}

/** Smoothing with SciPy's repeated refits and either automatic or given knots. */
function smoothWithRefit(problem: SmoothingProblem, t: number[] | undefined): SmoothingResult {
  if (t === undefined) {
    const selection = selectKnots(problem);
    const { fit } = selection.last;
    // Without interior knots, or at the knot limit, the least-squares spline is the answer.
    if (selection.ier === -2 || selection.ier === 1) {
      return { t: [...selection.last.t], c: fit.c, fp: fit.fp, ier: selection.ier };
    }
    return smoothOnKnots(problem, selection.last, selection.fp0);
  }
  const { x, k, periodic, xb, xe, fnName, s } = problem;
  checkSplineKnots(fnName, x, t, k, periodic);
  const step = leastSquaresSpline(problem, t);
  if (t.length === 2 * (k + 1) || step.fit.fp >= s) {
    return { t: [...t], c: step.fit.c, fp: step.fit.fp, ier: step.fit.fp >= s ? 1 : -2 };
  }
  const base = periodic ? periodicKnots([], xb, xe, k) : clampedKnots([], xb, xe, k);
  const fp0 = leastSquaresSpline(problem, base).fit.fp;
  return smoothOnKnots(problem, step, fp0);
}

/**
 * Sequence of knot vectors for a smoothing spline (SciPy `scipy.interpolate.generate_knots`).
 *
 * The first vector has no interior knots. Each later vector adds data points as
 * knots where the least-squares spline has the largest residual. The sequence
 * stops when the residual is at most `s`, or when the spline interpolates.
 * SciPy returns a generator; this function returns the array of all vectors.
 *
 * @param x - Non-decreasing data sites
 * @param y - Data values, or an array of coordinate arrays for a curve
 * @param options - `w`, `xb`, `xe`, `k`, `s`, `nest`, `bc_type`
 * @returns Knot vectors in the order in which they were tried
 *
 * @example
 * const x = [0, 1, 2, 3, 4, 5, 6];
 * const y = x.map(Math.sin);
 * const all = generate_knots(x, y, { s: 0.01 });
 * const t = all[all.length - 1];
 */
export function generate_knots(
  x: SplineVectorInput,
  y: SplineVectorInput | readonly SplineVectorInput[],
  options: GenerateKnotsOptions = {}
): number[][] {
  const fnName = 'generate_knots';
  const k = options.k ?? 3;
  const s = options.s ?? 0;
  checkDegree(fnName, k, 1);
  checkSmoothing(fnName, s);
  const periodic = boundaryIsPeriodic(fnName, options.bc_type);
  const cols = !isNestedSequence(y)
    ? [toNumericArray(fnName, y, 'y')]
    : readCoordinates(fnName, y as readonly SplineVectorInput[]);
  if (s === 0) {
    if (options.w !== undefined || options.nest !== undefined) {
      throw new RangeError(`${fnName}: s = 0 means interpolation; w and nest do not apply`);
    }
    const xs = toNumericArray(fnName, x, 'x');
    assertStrictIncreasing(fnName, xs, k + 1, 'x');
    if (cols[0].length !== xs.length) {
      throw new RangeError(`${fnName}: x and y must have the same length`);
    }
    return [interpolationKnots(xs, k, periodic && k > 1)];
  }
  const problem = smoothingProblem(fnName, x, cols, {
    w: options.w,
    xb: options.xb,
    xe: options.xe,
    k,
    s,
    nest: options.nest,
    periodic,
    rule: 'refit',
    positiveWeights: false,
  });
  return selectKnots(problem).sequence.map((t) => [...t]);
}

/**
 * Smoothing spline function with automatic knots (SciPy `scipy.interpolate.make_splrep`).
 *
 * Finds the spline `g` with the smallest jumps of its `k`-th derivative under
 * the condition `sum((w * (y - g(x)))^2) <= s`. The residual of the result is
 * equal to `s` within a relative tolerance of `0.001`, unless a polynomial of
 * degree `k` already satisfies the condition. `s = 0` interpolates.
 *
 * If `nest` stops the knot search before the condition holds, the result is
 * the least-squares spline on the knots found so far (as in FITPACK).
 *
 * @param x - Non-decreasing data sites (strictly increasing for `s = 0`)
 * @param y - Data values
 * @param options - `w`, `xb`, `xe`, `k`, `s`, `t`, `nest`, `bc_type`
 * @returns The fitted {@link BSpline}
 *
 * @example
 * const x = [0, 1, 2, 3, 4, 5, 6, 7];
 * const spl = make_splrep(x, x.map(Math.sin), { s: 0.05 });
 * spl.evaluate(2.5);
 */
export function make_splrep(
  x: SplineVectorInput,
  y: SplineVectorInput,
  options: MakeSplrepOptions = {}
): BSpline {
  const fnName = 'make_splrep';
  const k = options.k ?? 3;
  const s = options.s ?? 0;
  checkDegree(fnName, k, 1);
  checkSmoothing(fnName, s);
  const periodic = boundaryIsPeriodic(fnName, options.bc_type);
  const ys = toNumericArray(fnName, y, 'y');
  if (s === 0) {
    if (options.w !== undefined || options.nest !== undefined || options.t !== undefined) {
      throw new RangeError(`${fnName}: s = 0 means interpolation; w, t and nest do not apply`);
    }
    if (!periodic) return make_interp_spline(x, ys, k);
    return interpolatePeriodic(fnName, x, [ys], k).components[0];
  }
  const problem = smoothingProblem(fnName, x, [ys], {
    w: options.w,
    xb: options.xb,
    xe: options.xe,
    k,
    s,
    nest: options.nest,
    periodic,
    rule: 'refit',
    positiveWeights: false,
  });
  if (options.t !== undefined && options.nest !== undefined) {
    throw new RangeError(`${fnName}: give either t or nest`);
  }
  const t = options.t === undefined ? undefined : toNumericArray(fnName, options.t, 't');
  const fit = smoothWithRefit(problem, t);
  return new BSpline(fit.t, fit.c[0], k, periodic ? 'periodic' : true);
}

/** Periodic interpolating spline through all data points, for every degree. */
function interpolatePeriodic(
  fnName: string,
  x: SplineVectorInput,
  cols: readonly (readonly number[])[],
  k: number
): BSplineCurve {
  const problem = smoothingProblem(fnName, x, cols, {
    k,
    s: 0,
    periodic: true,
    rule: 'refit',
    positiveWeights: false,
  });
  assertStrictIncreasing(fnName, [...problem.x], 2, 'x');
  const t = interpolationKnots(problem.x, k, true);
  const { fit } = leastSquaresSpline(problem, t);
  return new BSplineCurve(t, fit.c, k, true);
}

/**
 * Smoothing spline curve with automatic knots (SciPy `scipy.interpolate.make_splprep`).
 *
 * Fits one spline per coordinate on common knots, under the condition
 * `sum(w^2 * |p - g(u)|^2) <= s`.
 *
 * @param x - Coordinates of the points: `[xs, ys, ...]`
 * @param options - `w`, `u`, `ub`, `ue`, `k`, `s`, `t`, `nest`, `bc_type`
 * @returns `{ spl, u }`: the curve and the parameter values of the data points
 *
 * @example
 * const phi = [0, 0.5, 1, 1.5, 2, 2.5, 3];
 * const { spl, u } = make_splprep([phi.map(Math.cos), phi.map(Math.sin)]);
 * spl.evaluate(0.5); // about [cos(1.5), sin(1.5)]
 */
export function make_splprep(
  x: readonly SplineVectorInput[],
  options: MakeSplprepOptions = {}
): MakeSplprepResult {
  const fnName = 'make_splprep';
  const k = options.k ?? 3;
  const s = options.s ?? 0;
  checkDegree(fnName, k, 1);
  checkSmoothing(fnName, s);
  const periodic = boundaryIsPeriodic(fnName, options.bc_type);
  const cols = readCoordinates(fnName, x);
  const u =
    options.u === undefined
      ? chordParameters(fnName, cols)
      : toNumericArray(fnName, options.u, 'u');
  if (u.length !== cols[0].length) {
    throw new RangeError(`${fnName}: u must have the length of the data`);
  }
  if (s === 0) {
    if (options.w !== undefined || options.nest !== undefined || options.t !== undefined) {
      throw new RangeError(`${fnName}: s = 0 means interpolation; w, t and nest do not apply`);
    }
    if (periodic) return { spl: interpolatePeriodic(fnName, u, cols, k), u };
    const parts = cols.map((col) => make_interp_spline(u, col, k));
    const c = parts.map((p) => p.c);
    return { spl: new BSplineCurve(parts[0].t, c, k), u };
  }
  if (options.t !== undefined && options.nest !== undefined) {
    throw new RangeError(`${fnName}: give either t or nest`);
  }
  const problem = smoothingProblem(fnName, u, cols, {
    w: options.w,
    xb: options.ub,
    xe: options.ue,
    k,
    s,
    nest: options.nest,
    periodic,
    rule: 'refit',
    positiveWeights: false,
  });
  const t = options.t === undefined ? undefined : toNumericArray(fnName, options.t, 't');
  const fit = smoothWithRefit(problem, t);
  return { spl: new BSplineCurve(fit.t, fit.c, k, periodic), u };
}

/** Options for {@link splprep}. */
export interface SplprepOptions {
  /** Positive weights (default all `1`). */
  w?: SplineVectorInput;
  /** Strictly increasing parameter values (default the normalised cumulative chord length). */
  u?: SplineVectorInput;
  /** Left end of the parameter interval (default `u[0]`). */
  ub?: number;
  /** Right end of the parameter interval (default the last `u`). */
  ue?: number;
  /** Degree `1 <= k <= 5` (default `3`). */
  k?: number;
  /** `0` smoothing spline (default), `-1` least-squares spline on the interior knots `t`. */
  task?: 0 | -1;
  /** Smoothing condition (default `m - sqrt(2 m)` for `m` points). */
  s?: number;
  /**
   * Full knot vector for `task = -1`, at least `2 k + 2` entries. As in FITPACK
   * only the interior knots are read; the `k + 1` knots at each end are set
   * from `ub` and `ue`.
   */
  t?: SplineVectorInput;
  /** Largest number of knots (default `m + 2 k`). */
  nest?: number;
  /** Closed curve; the last point is replaced by the first one. */
  per?: boolean;
}

/** Result of {@link splprep}. */
export interface SplprepResult {
  /** Knots, coefficients of each coordinate, and degree. */
  tck: { t: number[]; c: number[][]; k: number };
  /** Parameter values of the data points. */
  u: number[];
  /** Weighted sum of squared residuals. */
  fp: number;
  /**
   * FITPACK status: `0` residual equal to `s`, `-1` interpolating, `-2` a
   * polynomial (or, when closed, a point), `1` too few knots allowed, `2` or
   * `3` no convergence of the smoothing parameter.
   */
  ier: number;
}

/**
 * B-spline representation of an N-dimensional curve (SciPy `scipy.interpolate.splprep`).
 *
 * This is the FITPACK algorithm `parcur` (`clocur` for `per: true`). It differs
 * from {@link make_splprep} only in the rule for the knot search, so the two
 * can select different knots for the same `s`.
 *
 * @param x - Coordinates of the points: `[xs, ys, ...]`, at most 10 coordinates
 * @param options - `w`, `u`, `ub`, `ue`, `k`, `task`, `s`, `t`, `nest`, `per`
 * @returns `{ tck, u, fp, ier }`
 *
 * @example
 * const phi = Array.from({ length: 40 }, (_, i) => (2 * Math.PI * i) / 40);
 * const { tck, u } = splprep([phi.map(Math.cos), phi.map(Math.sin)], { s: 0 });
 * splev(u, { t: tck.t, c: tck.c[0], k: tck.k }); // the x coordinates
 */
export function splprep(
  x: readonly SplineVectorInput[],
  options: SplprepOptions = {}
): SplprepResult {
  const fnName = 'splprep';
  const k = options.k ?? 3;
  checkDegree(fnName, k, 1, 5);
  const cols = readCoordinates(fnName, x);
  if (cols.length > 10) throw new RangeError(`${fnName}: at most 10 coordinates are possible`);
  const m = cols[0].length;
  if (m <= k) throw new RangeError(`${fnName}: need more than k data points`);
  const periodic = options.per === true;
  if (periodic) for (const col of cols) col[m - 1] = col[0];
  const task = options.task ?? 0;
  if (task !== 0 && task !== -1) throw new RangeError(`${fnName}: task must be 0 or -1`);
  const u =
    options.u === undefined
      ? chordParameters(fnName, cols)
      : toNumericArray(fnName, options.u, 'u');
  if (u.length !== m) throw new RangeError(`${fnName}: u must have the length of the data`);
  assertStrictIncreasing(fnName, u, 2, 'u');
  const s = options.s ?? m - Math.sqrt(2 * m);
  checkSmoothing(fnName, s);
  const problem = smoothingProblem(fnName, u, cols, {
    w: options.w,
    xb: options.ub,
    xe: options.ue,
    k,
    s,
    nest: options.nest === undefined ? undefined : Math.max(options.nest, 2 * k + 3),
    periodic,
    rule: 'proportional',
    positiveWeights: true,
  });
  const { xb, xe } = problem;
  let fit: SmoothingResult;
  if (task === -1) {
    if (options.t === undefined) throw new TypeError(`${fnName}: task = -1 needs the knots t`);
    const full = toNumericArray(fnName, options.t, 't');
    if (full.length < 2 * k + 2) {
      throw new RangeError(`${fnName}: t needs at least 2 k + 2 = ${2 * k + 2} knots`);
    }
    const inner = full.slice(k + 1, full.length - k - 1);
    const t = periodic ? periodicKnots(inner, xb, xe, k) : clampedKnots(inner, xb, xe, k);
    checkSplineKnots(fnName, u, t, k, periodic);
    const { fit: ls } = leastSquaresSpline(problem, t);
    fit = { t, c: ls.c, fp: ls.fp, ier: 0 };
  } else {
    if (options.t !== undefined) throw new RangeError(`${fnName}: t needs task = -1`);
    if (s === 0) {
      const t = interpolationKnots(u, k, periodic);
      const { fit: ls } = leastSquaresSpline(problem, t);
      fit = { t, c: ls.c, fp: ls.fp, ier: -1 };
    } else {
      fit = fitSmoothingSpline(problem);
    }
  }
  return { tck: { t: fit.t, c: fit.c, k }, u, fp: fit.fp, ier: fit.ier };
}

/**
 * Weighted least-squares spline on given knots (SciPy `scipy.interpolate.make_lsq_spline`).
 *
 * Minimises `sum((w * (y - g(x)))^2)` by a banded QR factorisation.
 *
 * @param x - Non-decreasing data sites inside `[t[k], t[n]]`
 * @param y - Data values
 * @param t - Full knot vector, with the boundary knots
 * @param k - Degree (default `3`)
 * @param w - Weights (default all `1`)
 * @returns The fitted {@link BSpline}
 *
 * @example
 * const x = [0, 1, 2, 3, 4, 5, 6];
 * const t = [0, 0, 0, 0, 3, 6, 6, 6, 6];
 * make_lsq_spline(x, x.map((v) => v ** 3), t).evaluate(2.5); // 15.625
 */
export function make_lsq_spline(
  x: SplineVectorInput,
  y: SplineVectorInput,
  t: SplineVectorInput,
  k = 3,
  w?: SplineVectorInput
): BSpline {
  const fnName = 'make_lsq_spline';
  checkDegree(fnName, k, 0);
  const xs = toNumericArray(fnName, x, 'x');
  const ys = toNumericArray(fnName, y, 'y');
  const ts = toNumericArray(fnName, t, 't');
  assertNonDecreasing(fnName, xs, k + 1, 'x');
  assertFiniteArray(fnName, ys, 'y');
  if (xs.length !== ys.length) {
    throw new RangeError(`${fnName}: x and y must have the same length`);
  }
  assertNonDecreasing(fnName, ts, 2 * k + 2, 't');
  const n = ts.length - k - 1;
  if (xs[0] < ts[k] || xs[xs.length - 1] > ts[n]) {
    throw new RangeError(`${fnName}: x must lie between t[k] and t[t.length - k - 1]`);
  }
  if (n > xs.length) {
    throw new RangeError(`${fnName}: ${n} coefficients need at least as many data points`);
  }
  const problem: SmoothingProblem = {
    fnName,
    x: xs,
    y: [ys],
    w: readWeights(fnName, w, xs.length, false),
    xb: ts[k],
    xe: ts[n],
    k,
    s: 0,
    nest: ts.length,
    periodic: false,
    rule: 'refit',
  };
  return new BSpline(ts, leastSquaresSpline(problem, ts).fit.c[0], k, true);
}

/**
 * Cubic smoothing spline of the penalised regression problem
 * (SciPy `scipy.interpolate.make_smoothing_spline`).
 *
 * Minimises `sum(w * (y - g(x))^2) + lam * integral(g''(x)^2)` over all
 * functions with a square-integrable second derivative. The minimiser is a
 * natural cubic spline with knots at the data sites.
 *
 * @param x - Strictly increasing data sites, at least 5
 * @param y - Data values
 * @param w - Positive weights (default all `1`)
 * @param lam - Regularisation parameter `>= 0`; the default minimises the
 *   generalised cross-validation (GCV) criterion on `(0, x.length)`
 * @returns The natural cubic smoothing spline
 *
 * @example
 * const x = [0, 1, 2, 3, 4, 5];
 * make_smoothing_spline(x, [0.1, 0.9, 2.2, 2.8, 4.1, 5]).evaluate(2.5);
 */
export function make_smoothing_spline(
  x: SplineVectorInput,
  y: SplineVectorInput,
  w?: SplineVectorInput,
  lam?: number
): BSpline {
  const fnName = 'make_smoothing_spline';
  const xs = toNumericArray(fnName, x, 'x');
  const ys = toNumericArray(fnName, y, 'y');
  assertStrictIncreasing(fnName, xs, 5, 'x');
  assertFiniteArray(fnName, ys, 'y');
  if (xs.length !== ys.length) {
    throw new RangeError(`${fnName}: x and y must have the same length`);
  }
  const ws = readWeights(fnName, w, xs.length, true);
  if (lam !== undefined && !(typeof lam === 'number' && Number.isFinite(lam) && lam >= 0)) {
    throw new RangeError(`${fnName}: lam must be a finite non-negative number`);
  }
  const { t, c } = smoothingSplineCoefficients(xs, ys, ws, lam);
  return new BSpline(t, c, 3, true);
}

/** Spline tuple with one or several coefficient arrays, as returned by {@link splprep}. */
export type CurveTckInput =
  | TckInput
  | BSplineCurve
  | {
      readonly t: SplineVectorInput;
      readonly c: readonly SplineVectorInput[];
      readonly k: number;
    };
