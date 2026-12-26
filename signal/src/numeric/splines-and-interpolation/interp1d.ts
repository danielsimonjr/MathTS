/**
 * 1-D interpolation interfaces across NumPy, MATLAB, SciPy, and Mathcad:
 * - {@link interp} (NumPy `numpy.interp` with clamping, `left`/`right`/`period` + Mathcad `interp(vs, vx, vy, x)`)
 * - {@link linterp} (Mathcad linear interpolation with linear extrapolation & Unit support)
 * - {@link interp1} (MATLAB `interp1`: `linear | nearest | next | previous | pchip | cubic | v5cubic | spline | makima` + `extrap`)
 * - {@link interp1d} (SciPy `scipy.interpolate.interp1d`: `kind`, `axis`, `bounds_error`, `fill_value`, `assume_sorted`)
 * - {@link interpft} (MATLAB 1-D Fourier interpolation using exact arbitrary-length FFT)
 *
 * @packageDocumentation
 */

import { type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  convertQueryPoint,
  extractNumericOrUnitVector,
  isUnitValue,
  wrapUnit,
  type NumericOrUnit,
  type NumericOrUnitVector,
} from '@danielsimonjr/mathts-matrix/internal';
import { fftExactFloat64 } from '../../signal/transforms/fft-core-f64.js';
import {
  assertFiniteArray,
  assertStrictIncreasing,
  bracketSegment,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from './helpers.js';
import {
  buildCubicSplinePPoly,
  type MathcadSplineEvaluator,
  type UnitSplineEvaluator,
} from './cubic-splines.js';
import { Akima1DInterpolator, PchipInterpolator } from './shape-preserving.js';
import { PPoly, type PPForm, ppval } from './ppoly.js';
import {
  evaluateUnitQueries,
  fillOptionInYUnit,
  fillValueInYUnit,
  readUnitSamples,
} from './unit-samples.js';

/** Options for NumPy-compatible {@link interp}. */
export interface InterpOptions {
  /** Value to return for `x < xp[0]` (default `fp[0]`). */
  left?: number;
  /** Value to return for `x > xp[xp.length - 1]` (default `fp[fp.length - 1]`). */
  right?: number;
  /** Positive period for periodic interpolation (wraps `x` and `xp` modulo `period`). */
  period?: number;
}

/** {@link InterpOptions} for Unit samples: the fill values have the unit of `fp`, the period that of `xp`. */
export interface UnitInterpOptions {
  /** Value to return for `x < xp[0]` (default `fp[0]`). */
  left?: NumericOrUnit;
  /** Value to return for `x > xp[xp.length - 1]` (default the last entry of `fp`). */
  right?: NumericOrUnit;
  /** Positive period for periodic interpolation. */
  period?: NumericOrUnit;
}

/** Single-point linear interpolation with NumPy clamping semantics. */
function numpyInterpScalar(
  q: number,
  xp: readonly number[],
  fp: readonly number[],
  left: number,
  right: number
): number {
  if (Number.isNaN(q)) return NaN;
  const n = xp.length;
  if (n === 1) {
    if (q < xp[0]) return left;
    if (q > xp[0]) return right;
    return fp[0];
  }
  if (q < xp[0]) return left;
  if (q > xp[n - 1]) return right;
  if (q === xp[0]) return fp[0];
  if (q === xp[n - 1]) return fp[n - 1];

  const i = bracketSegment(xp, q);
  const dx = xp[i + 1] - xp[i];
  if (dx === 0) return fp[i];
  const slope = (fp[i + 1] - fp[i]) / dx;
  return fp[i] + slope * (q - xp[i]);
}

/**
 * One-dimensional piecewise linear interpolation (NumPy `numpy.interp` parity)
 * and Mathcad spline evaluation (`interp(vs, vx, vy, x)`).
 *
 * NumPy form `interp(x, xp, fp, options?)`:
 * - Clamps out-of-range queries to `left ?? fp[0]` and `right ?? fp[fp.length - 1]`.
 * - Supports `period` for periodic data wrapping (identical to NumPy `np.interp(..., period=P)`).
 * - Accepts scalar `x` (returns `number`) or array `x` (returns `number[]`).
 *
 * Mathcad form `interp(vs, vx, vy, x)`:
 * - When `vs` is a spline evaluator returned by `lspline` / `pspline` / `cspline` (or a `PPoly` / `PPForm`),
 *   evaluates that spline at `x`.
 *
 * Both forms take Unit samples: the queries must have the dimension of `xp`, and the result has the
 * unit of `fp`.
 *
 * @param xOrVs - Query point(s) (NumPy form) or spline object (Mathcad form)
 * @param xpInput - Increasing x-coordinates of data points
 * @param fpInput - Corresponding y-values
 * @param leftOrOpts - Optional `left` fill value, `{ left, right, period }` options, or query `x` (Mathcad form)
 * @param rightVal - Optional `right` fill value when 4th arg is numeric `left`
 * @returns Interpolated scalar or array
 *
 * @example
 * interp([-1, 0.5, 9], [0, 1, 2, 4, 7], [0, 2, 3, 3.5, 9]); // [0, 1, 9]
 */
export function interp(
  x: number,
  xp: SplineVectorInput,
  fp: SplineVectorInput,
  leftOrOpts?: number | InterpOptions,
  rightVal?: number
): number;
export function interp(
  x: SplineVectorInput,
  xp: SplineVectorInput,
  fp: SplineVectorInput,
  leftOrOpts?: number | InterpOptions,
  rightVal?: number
): number[];
export function interp(
  vs: MathcadSplineEvaluator | PPoly | PPForm,
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  x: number
): number;
export function interp(
  vs: MathcadSplineEvaluator | PPoly | PPForm,
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  x: SplineVectorInput
): number[];
export function interp(
  x: NumericOrUnit,
  xp: NumericOrUnitVector,
  fp: NumericOrUnitVector,
  opts?: UnitInterpOptions
): NumericOrUnit;
export function interp(
  x: NumericOrUnitVector,
  xp: NumericOrUnitVector,
  fp: NumericOrUnitVector,
  opts?: UnitInterpOptions
): NumericOrUnit[];
export function interp(
  vs: UnitSplineEvaluator,
  vx: NumericOrUnitVector,
  vy: NumericOrUnitVector,
  x: NumericOrUnit
): NumericOrUnit;
export function interp(
  xOrVs:
    | number
    | NumericOrUnit
    | NumericOrUnitVector
    | UnitSplineEvaluator
    | SplineVectorInput
    | MathcadSplineEvaluator
    | PPoly
    | PPForm,
  xpInput: SplineVectorInput | NumericOrUnitVector,
  fpInput: SplineVectorInput | NumericOrUnitVector,
  leftOrOpts?: NumericOrUnit | InterpOptions | UnitInterpOptions | SplineVectorInput,
  rightVal?: number
): number | number[] | NumericOrUnit | NumericOrUnit[] {
  // Mathcad form: interp(vs, vx, vy, x)
  if (
    typeof xOrVs === 'function' ||
    xOrVs instanceof PPoly ||
    (xOrVs !== null && typeof xOrVs === 'object' && 'form' in xOrVs && xOrVs.form === 'pp')
  ) {
    if (leftOrOpts === undefined) {
      throw new TypeError('interp: Mathcad form interp(vs, vx, vy, x) requires query x');
    }
    if (xOrVs instanceof PPoly) {
      return typeof leftOrOpts === 'number'
        ? xOrVs.evaluate(leftOrOpts)
        : xOrVs.evaluate(leftOrOpts as SplineVectorInput);
    }
    if (typeof xOrVs === 'function') {
      if (isUnitValue(leftOrOpts)) return (xOrVs as UnitSplineEvaluator)(leftOrOpts);
      const ev = xOrVs as MathcadSplineEvaluator;
      if (typeof leftOrOpts === 'number') return ev(leftOrOpts);
      const pts = toNumericArray('interp', leftOrOpts, 'x');
      return pts.map((q) => ev(q));
    }
    const pp = xOrVs as PPForm;
    return typeof leftOrOpts === 'number'
      ? (ppval(pp, leftOrOpts) as number)
      : (ppval(pp, leftOrOpts as SplineVectorInput) as number[]);
  }

  const samples = readUnitSamples('interp', xpInput, fpInput);
  if (samples !== null) {
    if (leftOrOpts !== undefined && (typeof leftOrOpts !== 'object' || isUnitValue(leftOrOpts))) {
      throw new TypeError('interp: with Unit samples, pass { left, right, period } options');
    }
    const { left, right, period } = (leftOrOpts ?? {}) as UnitInterpOptions;
    const fill = (v: NumericOrUnit | undefined): number | undefined =>
      v === undefined ? undefined : fillValueInYUnit<never>('interp', v, samples.yUnit);
    const opts: InterpOptions = {
      left: fill(left),
      right: fill(right),
      period:
        period === undefined
          ? undefined
          : convertQueryPoint('interp', period, samples.xUnit, 'period'),
    };
    return evaluateUnitQueries('interp', samples, xOrVs, (q) =>
      interp(q, samples.xs, samples.ys, opts)
    );
  }

  let xp = toNumericArray('interp', xpInput, 'xp');
  let fp = toNumericArray('interp', fpInput, 'fp');
  if (xp.length !== fp.length || xp.length === 0) {
    throw new RangeError('interp: xp and fp must be non-empty and have the same length');
  }

  let opts: InterpOptions = {};
  if (typeof leftOrOpts === 'number') {
    opts = { left: leftOrOpts, right: rightVal };
  } else if (
    leftOrOpts !== undefined &&
    typeof leftOrOpts === 'object' &&
    !Array.isArray(leftOrOpts)
  ) {
    opts = leftOrOpts as InterpOptions;
  }

  const period = opts.period;
  if (period !== undefined) {
    if (typeof period !== 'number' || !Number.isFinite(period) || period <= 0) {
      throw new RangeError('interp: period must be a finite positive number');
    }
    const pairs = xp.map((xv, idx) => {
      let w = xv % period;
      if (w < 0) w += period;
      return { x: w, f: fp[idx] };
    });
    pairs.sort((a, b) => a.x - b.x);
    const n = pairs.length;
    const extX = new Array<number>(n + 2);
    const extF = new Array<number>(n + 2);
    extX[0] = pairs[n - 1].x - period;
    extF[0] = pairs[n - 1].f;
    for (let i = 0; i < n; i++) {
      extX[i + 1] = pairs[i].x;
      extF[i + 1] = pairs[i].f;
    }
    extX[n + 1] = pairs[0].x + period;
    extF[n + 1] = pairs[0].f;
    xp = extX;
    fp = extF;
  }

  const left = opts.left ?? fp[0];
  const right = opts.right ?? fp[fp.length - 1];

  const evalOne = (q: number): number => {
    if (Number.isNaN(q)) return NaN;
    let qe = q;
    if (period !== undefined) {
      if (!Number.isFinite(q)) return NaN;
      qe = q % period;
      if (qe < 0) qe += period;
    }
    return numpyInterpScalar(qe, xp, fp, left, right);
  };

  if (typeof xOrVs === 'number') {
    return evalOne(xOrVs);
  }
  const qs = toNumericArray('interp', xOrVs, 'x');
  return qs.map(evalOne);
}

/**
 * Mathcad linear interpolation (`linterp`) with linear extrapolation outside `[vx[0], vx[n - 1]]`.
 *
 * Supports scalar or vector queries and preserves physical Units when Unit arrays are supplied.
 *
 * @param vx - Strictly increasing x-coordinates (at least 2 points)
 * @param vy - Corresponding y-values
 * @param x - Query point (or vector of numeric query points)
 * @returns Linearly interpolated value(s)
 */
export function linterp(vx: SplineVectorInput, vy: SplineVectorInput, x: number): number;
export function linterp(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  x: SplineVectorInput
): number[];
export function linterp(
  vx: NumericOrUnitVector,
  vy: readonly UnitInstance[],
  x: NumericOrUnit
): UnitInstance;
export function linterp(
  vx: NumericOrUnitVector,
  vy: NumericOrUnitVector,
  x: readonly NumericOrUnit[]
): NumericOrUnit[];
export function linterp(
  vx: NumericOrUnitVector | SplineVectorInput,
  vy: NumericOrUnitVector | SplineVectorInput,
  x: NumericOrUnit | SplineVectorInput | readonly NumericOrUnit[]
): NumericOrUnit | number[] | NumericOrUnit[] {
  const vxNorm: NumericOrUnitVector = vx instanceof Float64Array ? Array.from(vx) : vx;
  const vyNorm: NumericOrUnitVector = vy instanceof Float64Array ? Array.from(vy) : vy;
  const { values: xs, unit: xUnit } = extractNumericOrUnitVector('linterp', vxNorm, 'vx');
  const { values: ys, unit: yUnit } = extractNumericOrUnitVector('linterp', vyNorm, 'vy');
  if (xs.length !== ys.length || xs.length < 2) {
    throw new RangeError('linterp: requires at least 2 points with matching lengths');
  }
  assertStrictIncreasing('linterp', xs, 2, 'vx');
  assertFiniteArray('linterp', ys, 'vy');

  const evalScalar = (q: number): number => {
    if (Number.isNaN(q)) return NaN;
    const i = bracketSegment(xs, q);
    const t = (q - xs[i]) / (xs[i + 1] - xs[i]);
    return ys[i] + t * (ys[i + 1] - ys[i]);
  };

  if (Array.isArray(x) || x instanceof Float64Array) {
    if (xUnit !== null || yUnit !== null) {
      return evaluateUnitQueries('linterp', { xs, ys, xUnit, yUnit }, x, evalScalar);
    }
    const qs = toNumericArray('linterp', x, 'x');
    return qs.map(evalScalar);
  }
  const qNum = convertQueryPoint('linterp', x as NumericOrUnit, xUnit, 'x');
  return wrapUnit(evalScalar(qNum), yUnit);
}

/** Supported interpolation methods for MATLAB {@link interp1}. */
export type Interp1Method =
  'linear' | 'nearest' | 'next' | 'previous' | 'pchip' | 'cubic' | 'v5cubic' | 'spline' | 'makima';

/** Build a quadratic interpolating B-spline / PPoly for SciPy `interp1d(kind='quadratic')` (not-a-knot / midpoint knots). */
function buildQuadraticSplineEvaluator(
  xs: readonly number[],
  ys: readonly number[]
): (q: number) => number {
  const n = xs.length;
  if (n < 3) {
    throw new RangeError('interp1d: quadratic interpolation requires at least 3 data points');
  }
  // SciPy interp1d(kind='quadratic') calls make_interp_spline(x, y, k=2):
  // clamped knots of degree 2 with interior knots at midpoints 0.5 * (x[1..n-3] + x[2..n-2])
  const k = 2;
  const numInterior = n - k - 1;
  const m = n + k + 1;
  const t = new Array<number>(m);
  for (let i = 0; i <= k; i++) {
    t[i] = xs[0];
    t[m - 1 - i] = xs[n - 1];
  }
  for (let j = 0; j < numInterior; j++) {
    t[k + 1 + j] = 0.5 * (xs[j + 1] + xs[j + 2]);
  }
  // Build collocation matrix (n x n) and solve via dense/banded solver
  const findSpan = (u: number): number => {
    if (u >= t[n]) return n - 1;
    if (u <= t[k]) return k;
    let lo = k;
    let hi = n;
    while (hi - lo > 1) {
      const mid = (lo + hi) >>> 1;
      if (t[mid] <= u) lo = mid;
      else hi = mid;
    }
    return lo;
  };
  const basis2 = (span: number, u: number): [number, number, number] => {
    const N = [1, 0, 0];
    const left = [0, 0, 0];
    const right = [0, 0, 0];
    for (let j = 1; j <= 2; j++) {
      left[j] = u - t[span + 1 - j];
      right[j] = t[span + j] - u;
      let saved = 0;
      for (let r = 0; r < j; r++) {
        const denom = right[r + 1] + left[j - r];
        const temp = denom === 0 ? 0 : N[r] / denom;
        N[r] = saved + right[r + 1] * temp;
        saved = left[j - r] * temp;
      }
      N[j] = saved;
    }
    return [N[0], N[1], N[2]];
  };

  // Tridiagonal system for degree-2 B-spline interpolation!
  const lower = new Array<number>(n - 1).fill(0);
  const diag = new Array<number>(n).fill(0);
  const upper = new Array<number>(n - 1).fill(0);
  for (let i = 0; i < n; i++) {
    const span = findSpan(xs[i]);
    const b = basis2(span, xs[i]);
    for (let j = 0; j <= 2; j++) {
      const col = span - 2 + j;
      if (col === i) diag[i] = b[j];
      else if (col === i - 1) lower[i - 1] = b[j];
      else if (col === i + 1) upper[i] = b[j];
    }
  }
  // Solve tridiagonal for B-spline coefficients
  // Note: At i=0 span=2 so cols=[0,1,2] with b=[1,0,0]; at i=n-1 span=n-1 cols=[n-3,n-2,n-1] with b=[0,0,1].
  // All interior rows have cols in {i-1, i, i+1}, so it is strictly tridiagonal!
  // Perform pivoted tridiagonal solve directly via dense fallback if needed
  const c = solveTridiagSimple(lower, diag, upper, ys);
  return (q: number): number => {
    if (Number.isNaN(q)) return NaN;
    // Extrapolate using boundary polynomial piece if outside [xs[0], xs[n-1]]
    const span = q < xs[0] ? k : q > xs[n - 1] ? n - 1 : findSpan(q);
    const b = basis2(span, q);
    return b[0] * c[span - 2] + b[1] * c[span - 1] + b[2] * c[span];
  };
}

/** Local tridiagonal solve helper for quadratic B-spline collocation. */
function solveTridiagSimple(
  lower: readonly number[],
  diag: readonly number[],
  upper: readonly number[],
  rhs: readonly number[]
): number[] {
  const n = diag.length;
  const cPrime = new Float64Array(n);
  const dPrime = new Float64Array(n);
  cPrime[0] = upper[0] / diag[0];
  dPrime[0] = rhs[0] / diag[0];
  for (let i = 1; i < n; i++) {
    const denom = diag[i] - lower[i - 1] * cPrime[i - 1];
    if (i < n - 1) cPrime[i] = upper[i] / denom;
    dPrime[i] = (rhs[i] - lower[i - 1] * dPrime[i - 1]) / denom;
  }
  const x = new Array<number>(n);
  x[n - 1] = dPrime[n - 1];
  for (let i = n - 2; i >= 0; i--) {
    x[i] = dPrime[i] - cPrime[i] * x[i + 1];
  }
  return x;
}

/**
 * Evaluate MATLAB `v5cubic` (Catmull-Rom / Keys cubic convolution for uniform grids,
 * falling back to PCHIP for non-uniform grids, matching MATLAB's `interp1(..., 'v5cubic')`).
 */
function evalV5Cubic(xs: readonly number[], ys: readonly number[], q: number): number {
  const n = xs.length;
  if (n < 4) {
    return new PchipInterpolator(xs, ys, true).evaluate(q);
  }
  // Check uniform spacing
  const h = xs[1] - xs[0];
  let uniform = true;
  for (let i = 1; i < n - 1; i++) {
    if (Math.abs(xs[i + 1] - xs[i] - h) > 1e-10 * Math.abs(h)) {
      uniform = false;
      break;
    }
  }
  if (!uniform) {
    return new PchipInterpolator(xs, ys, true).evaluate(q);
  }
  const idx = bracketSegment(xs, q);
  const s = (q - xs[idx]) / h;
  const s2 = s * s;
  const s3 = s2 * s;
  const ym1 = idx === 0 ? 3 * ys[0] - 3 * ys[1] + ys[2] : ys[idx - 1];
  const y0 = ys[idx];
  const y1 = ys[idx + 1];
  const y2 = idx + 2 < n ? ys[idx + 2] : 3 * ys[n - 1] - 3 * ys[n - 2] + ys[n - 3];
  return (
    0.5 *
    ((-ym1 + 3 * y0 - 3 * y1 + y2) * s3 +
      (2 * ym1 - 5 * y0 + 4 * y1 - y2) * s2 +
      (-ym1 + y1) * s +
      2 * y0)
  );
}

/**
 * MATLAB-compatible 1-D data interpolation (`interp1`).
 *
 * Supports methods `'linear'` (default), `'nearest'`, `'next'`, `'previous'`,
 * `'pchip'`, `'cubic'` / `'v5cubic'`, `'spline'`, and `'makima'`.
 *
 * Out-of-bounds behavior matches MATLAB:
 * - `'spline'`, `'pchip'`, and `'makima'` extrapolate by default unless a numeric `extrap` fill value is provided.
 * - `'linear'`, `'nearest'`, `'next'`, `'previous'`, `'cubic'`, `'v5cubic'` return `NaN` out of bounds unless `extrap` is `'extrap'` or a numeric fill value.
 *
 * The samples may be Units: the queries then have the dimension of `x`, and the result and a numeric
 * fill value have the unit of `v`. An out-of-range query without a fill value stays a plain `NaN`.
 *
 * @param x - Strictly increasing sample points
 * @param v - Corresponding sample values
 * @param xq - Query point or vector of query points
 * @param method - Interpolation method (default `'linear'`)
 * @param extrap - `'extrap'` to extrapolate, or a numeric fill value for out-of-range queries
 * @returns Interpolated scalar or array
 *
 * @example
 * interp1([0, 1, 2, 3], [0, 1, 4, 9], [0.5, 1.5, 2.5], 'spline');
 */
export function interp1(
  x: SplineVectorInput,
  v: SplineVectorInput,
  xq: number,
  method?: Interp1Method,
  extrap?: 'extrap' | number
): number;
export function interp1(
  x: SplineVectorInput,
  v: SplineVectorInput,
  xq: SplineVectorInput,
  method?: Interp1Method,
  extrap?: 'extrap' | number
): number[];
export function interp1(
  x: NumericOrUnitVector,
  v: NumericOrUnitVector,
  xq: NumericOrUnit,
  method?: Interp1Method,
  extrap?: 'extrap' | NumericOrUnit
): NumericOrUnit;
export function interp1(
  x: NumericOrUnitVector,
  v: NumericOrUnitVector,
  xq: NumericOrUnitVector,
  method?: Interp1Method,
  extrap?: 'extrap' | NumericOrUnit
): NumericOrUnit[];
export function interp1(
  x: SplineVectorInput | NumericOrUnitVector,
  v: SplineVectorInput | NumericOrUnitVector,
  xq: number | SplineVectorInput | NumericOrUnit | NumericOrUnitVector,
  method: Interp1Method = 'linear',
  extrap?: 'extrap' | NumericOrUnit
): number | number[] | NumericOrUnit | NumericOrUnit[] {
  const samples = readUnitSamples('interp1', x, v);
  if (samples !== null) {
    const fill =
      extrap === undefined ? undefined : fillValueInYUnit('interp1', extrap, samples.yUnit);
    // The interpolant is built once and queried with numbers.
    const at = interp1Evaluator(samples.xs, samples.ys, method, fill);
    return evaluateUnitQueries('interp1', samples, xq, at);
  }
  const at = interp1Evaluator(x, v, method, extrap as 'extrap' | number | undefined);
  if (typeof xq === 'number') return at(xq);
  const qs = toNumericArray('interp1', xq, 'xq');
  return qs.map(at);
}

/** The interpolant of {@link interp1} as a function of one query. */
function interp1Evaluator(
  x: unknown,
  v: unknown,
  method: Interp1Method,
  extrap?: 'extrap' | number
): (q: number) => number {
  const xs = toNumericArray('interp1', x, 'x');
  const vs = toNumericArray('interp1', v, 'v');
  if (xs.length !== vs.length) {
    throw new RangeError('interp1: x and v must have the same length');
  }
  assertStrictIncreasing('interp1', xs, 2, 'x');
  assertFiniteArray('interp1', vs, 'v');

  const n = xs.length;
  const xMin = xs[0];
  const xMax = xs[n - 1];

  const defaultExtrap = method === 'spline' || method === 'pchip' || method === 'makima';
  const shouldExtrap = extrap === 'extrap' || (extrap === undefined && defaultExtrap);
  const fillVal = typeof extrap === 'number' ? extrap : NaN;

  let evalCore: (q: number) => number;
  switch (method) {
    case 'linear':
      evalCore = (q: number) => {
        const i = bracketSegment(xs, q);
        const t = (q - xs[i]) / (xs[i + 1] - xs[i]);
        return vs[i] + t * (vs[i + 1] - vs[i]);
      };
      break;
    case 'nearest':
      evalCore = (q: number) => {
        if (q <= xMin) return vs[0];
        if (q >= xMax) return vs[n - 1];
        const i = bracketSegment(xs, q);
        const dL = q - xs[i];
        const dR = xs[i + 1] - q;
        // MATLAB rounds midpoint ties upward (toward right neighbor)
        return dL < dR ? vs[i] : vs[i + 1];
      };
      break;
    case 'previous':
      evalCore = (q: number) => {
        if (q < xMin) return vs[0];
        if (q >= xMax) return vs[n - 1];
        const i = bracketSegment(xs, q);
        return vs[i];
      };
      break;
    case 'next':
      evalCore = (q: number) => {
        if (q <= xMin) return vs[0];
        if (q > xMax) return vs[n - 1];
        const i = bracketSegment(xs, q);
        return q === xs[i] ? vs[i] : vs[i + 1];
      };
      break;
    case 'pchip': {
      const pc = new PchipInterpolator(xs, vs, true);
      evalCore = (q: number) => pc.evaluate(q);
      break;
    }
    case 'spline': {
      const sp = buildCubicSplinePPoly(xs, vs, 'not-a-knot', true, 'interp1');
      evalCore = (q: number) => sp.evaluate(q);
      break;
    }
    case 'makima': {
      const ak = new Akima1DInterpolator(xs, vs, { method: 'makima', extrapolate: true });
      evalCore = (q: number) => ak.evaluate(q);
      break;
    }
    case 'cubic':
    case 'v5cubic':
      evalCore = (q: number) => evalV5Cubic(xs, vs, q);
      break;
    default:
      throw new RangeError(`interp1: unsupported method '${String(method)}'`);
  }

  return (q: number): number => {
    if (Number.isNaN(q)) return NaN;
    if (!shouldExtrap && (q < xMin || q > xMax)) {
      return fillVal;
    }
    return evalCore(q);
  };
}

/** Interpolation kind for SciPy-compatible {@link interp1d}. */
export type Interp1dKind =
  | 'linear'
  | 'nearest'
  | 'nearest-up'
  | 'zero'
  | 'slinear'
  | 'quadratic'
  | 'cubic'
  | 'previous'
  | 'next'
  | 'pchip'
  | 'akima'
  | 'makima'
  | 0
  | 1
  | 2
  | 3;

/** Options for SciPy-compatible {@link interp1d}. */
export interface Interp1dOptions {
  /** Interpolation kind (default `'linear'`). */
  kind?: Interp1dKind;
  /** Axis of `y` along which to interpolate for 2-D `y` (default `-1`, last axis). */
  axis?: number;
  /** Throw `RangeError` when query point is outside `[min(x), max(x)]` (default `true` unless `fill_value === 'extrapolate'`). */
  bounds_error?: boolean;
  /** CamelCase alias of `bounds_error`. */
  boundsError?: boolean;
  /** Out-of-bounds fill value: number, `[below, above]` pair, or `'extrapolate'` (default `NaN`). */
  fill_value?: number | readonly [number, number] | 'extrapolate';
  /** CamelCase alias of `fill_value`. */
  fillValue?: number | readonly [number, number] | 'extrapolate';
  /** Skip sorting `(x, y)` when `x` is already sorted ascending (default `false`). */
  assume_sorted?: boolean;
  /** CamelCase alias of `assume_sorted`. */
  assumeSorted?: boolean;
}

/** Callable interpolator returned by {@link interp1d}. */
export interface Interp1dCallable {
  (xNew: number): number;
  (xNew: SplineVectorInput): number[];
}

/** {@link Interp1dOptions} for Unit samples: the fill values have the unit of `y`. */
export interface UnitInterp1dOptions extends Omit<Interp1dOptions, 'fill_value' | 'fillValue'> {
  /** Out-of-bounds fill value: Unit, `[below, above]` pair, or `'extrapolate'` (default `NaN`). */
  fill_value?: NumericOrUnit | readonly [NumericOrUnit, NumericOrUnit] | 'extrapolate';
  /** CamelCase alias of `fill_value`. */
  fillValue?: NumericOrUnit | readonly [NumericOrUnit, NumericOrUnit] | 'extrapolate';
}

/** Callable interpolator returned by {@link interp1d} for Unit samples. */
export interface UnitInterp1dCallable {
  (xNew: NumericOrUnit): NumericOrUnit;
  (xNew: NumericOrUnitVector): NumericOrUnit[];
}

/** Callable multi-channel interpolator returned by {@link interp1d} for 2-D `y`. */
export interface Interp1dMatrixCallable {
  (xNew: number): number[];
  (xNew: SplineVectorInput): number[][];
}

/** Build a single 1-D evaluator for `interp1d`. */
function buildSingleInterp1d(
  xs: readonly number[],
  ys: readonly number[],
  kind: Interp1dKind,
  boundsError: boolean,
  fillValue: number | readonly [number, number] | 'extrapolate'
): (q: number) => number {
  const n = xs.length;
  const xMin = xs[0];
  const xMax = xs[n - 1];
  const extrap = fillValue === 'extrapolate';
  const belowVal = Array.isArray(fillValue)
    ? fillValue[0]
    : typeof fillValue === 'number'
      ? fillValue
      : NaN;
  const aboveVal = Array.isArray(fillValue)
    ? fillValue[1]
    : typeof fillValue === 'number'
      ? fillValue
      : NaN;

  let core: (q: number) => number;
  switch (kind) {
    case 'linear':
    case 'slinear':
    case 1:
      core = (q: number) => {
        const i = bracketSegment(xs, q);
        const t = (q - xs[i]) / (xs[i + 1] - xs[i]);
        return ys[i] + t * (ys[i + 1] - ys[i]);
      };
      break;
    case 'nearest':
      core = (q: number) => {
        if (q <= xMin) return ys[0];
        if (q >= xMax) return ys[n - 1];
        const i = bracketSegment(xs, q);
        const dL = q - xs[i];
        const dR = xs[i + 1] - q;
        // SciPy 'nearest' rounds half-integers down (left neighbor on exact midpoint)
        return dL <= dR ? ys[i] : ys[i + 1];
      };
      break;
    case 'nearest-up':
      core = (q: number) => {
        if (q <= xMin) return ys[0];
        if (q >= xMax) return ys[n - 1];
        const i = bracketSegment(xs, q);
        const dL = q - xs[i];
        const dR = xs[i + 1] - q;
        return dL < dR ? ys[i] : ys[i + 1];
      };
      break;
    case 'zero':
    case 'previous':
    case 0:
      core = (q: number) => {
        if (q < xMin) return ys[0];
        if (q >= xMax) return ys[n - 1];
        return ys[bracketSegment(xs, q)];
      };
      break;
    case 'next':
      core = (q: number) => {
        if (q <= xMin) return ys[0];
        if (q > xMax) return ys[n - 1];
        const i = bracketSegment(xs, q);
        return q === xs[i] ? ys[i] : ys[i + 1];
      };
      break;
    case 'quadratic':
    case 2:
      core = buildQuadraticSplineEvaluator(xs, ys);
      break;
    case 'cubic':
    case 3: {
      const pp = buildCubicSplinePPoly(xs, ys, 'not-a-knot', true, 'interp1d');
      core = (q: number) => pp.evaluate(q);
      break;
    }
    case 'pchip': {
      const pc = new PchipInterpolator(xs, ys, true);
      core = (q: number) => pc.evaluate(q);
      break;
    }
    case 'akima':
    case 'makima': {
      const ak = new Akima1DInterpolator(xs, ys, { method: kind, extrapolate: true });
      core = (q: number) => ak.evaluate(q);
      break;
    }
    default:
      throw new RangeError(`interp1d: unsupported kind '${String(kind)}'`);
  }

  return (q: number): number => {
    if (Number.isNaN(q)) return NaN;
    if (q < xMin) {
      if (boundsError) {
        throw new RangeError(
          `interp1d: query value ${q} is below interpolation range [${xMin}, ${xMax}]`
        );
      }
      return extrap ? core(q) : belowVal;
    }
    if (q > xMax) {
      if (boundsError) {
        throw new RangeError(
          `interp1d: query value ${q} is above interpolation range [${xMin}, ${xMax}]`
        );
      }
      return extrap ? core(q) : aboveVal;
    }
    return core(q);
  };
}

/**
 * SciPy-compatible 1-D interpolation factory (`scipy.interpolate.interp1d`).
 *
 * Returns a reusable callable interpolator supporting `kind` (`'linear'`, `'nearest'`,
 * `'nearest-up'`, `'zero'`, `'slinear'`, `'quadratic'`, `'cubic'`, `'previous'`, `'next'`,
 * or integer orders `0..3`), `bounds_error`, `fill_value` (scalar, `[below, above]`, or
 * `'extrapolate'`), `assume_sorted`, and 2-D `y` along `axis`. The samples `x` and a 1-D `y` may be
 * Units: the queries then have the dimension of `x`, and the results have the unit of `y`.
 *
 * @param x - 1-D array of real x-coordinates
 * @param y - 1-D or 2-D array of corresponding y-values
 * @param options - Configuration options (or shorthand `kind` string)
 * @returns Reusable callable interpolator
 */
export function interp1d(
  x: SplineVectorInput,
  y: SplineVectorInput,
  options?: Interp1dOptions | Interp1dKind
): Interp1dCallable;
export function interp1d(
  x: SplineVectorInput,
  y: readonly (readonly number[])[],
  options?: Interp1dOptions | Interp1dKind
): Interp1dMatrixCallable;
export function interp1d(
  x: NumericOrUnitVector,
  y: NumericOrUnitVector,
  options?: UnitInterp1dOptions | Interp1dKind
): UnitInterp1dCallable;
export function interp1d(
  x: SplineVectorInput | NumericOrUnitVector,
  y: SplineVectorInput | readonly (readonly number[])[] | NumericOrUnitVector,
  options: Interp1dOptions | UnitInterp1dOptions | Interp1dKind = {}
): Interp1dCallable | Interp1dMatrixCallable | UnitInterp1dCallable {
  const samples = readUnitSamples('interp1d', x, y);
  if (samples !== null) {
    const given: UnitInterp1dOptions = typeof options === 'object' ? options : { kind: options };
    const { fill_value, fillValue, ...rest } = given;
    const at = interp1d(samples.xs, samples.ys, {
      ...rest,
      fill_value: fillOptionInYUnit('interp1d', fill_value ?? fillValue, samples),
    });
    return ((xNew: unknown) =>
      evaluateUnitQueries('interp1d', samples, xNew, at)) as UnitInterp1dCallable;
  }
  return interp1dNumbers(
    x as SplineVectorInput,
    y as SplineVectorInput | readonly (readonly number[])[],
    options as Interp1dOptions | Interp1dKind
  );
}

/** {@link interp1d} of plain numbers. */
function interp1dNumbers(
  x: SplineVectorInput,
  y: SplineVectorInput | readonly (readonly number[])[],
  options: Interp1dOptions | Interp1dKind
): Interp1dCallable | Interp1dMatrixCallable {
  const opts: Interp1dOptions =
    typeof options === 'string' || typeof options === 'number' ? { kind: options } : options;
  const kind: Interp1dKind = opts.kind ?? 'linear';
  const fillVal = opts.fill_value ?? opts.fillValue ?? NaN;
  const explicitBounds = opts.bounds_error ?? opts.boundsError;
  const boundsError = explicitBounds ?? fillVal !== 'extrapolate';
  const assumeSorted = opts.assume_sorted ?? opts.assumeSorted ?? false;

  let xs = toNumericArray('interp1d', x, 'x');
  if (xs.length < 2) {
    throw new RangeError('interp1d: x must contain at least 2 points');
  }
  assertFiniteArray('interp1d', xs, 'x');

  // Detect 2-D y input
  const is2D = Array.isArray(y) && y.length > 0 && Array.isArray(y[0]);
  if (is2D) {
    const yMat = toNumericMatrix('interp1d', y, 'y');
    const axis = opts.axis ?? -1;
    const normAxis = axis < 0 ? 2 + axis : axis;
    if (normAxis !== 0 && normAxis !== 1) {
      throw new RangeError(`interp1d: axis ${axis} out of bounds for 2-D y`);
    }
    const order = xs.map((_, i) => i);
    if (!assumeSorted) {
      order.sort((a, b) => xs[a] - xs[b]);
      xs = order.map((i) => xs[i]);
    }
    assertStrictIncreasing('interp1d', xs, 2, 'x');

    let channels: number[][];
    if (normAxis === 1) {
      // Each row is a series of length xs.length
      if (yMat.some((r) => r.length !== xs.length)) {
        throw new RangeError('interp1d: y axis 1 length must match x.length');
      }
      channels = yMat.map((row) => order.map((i) => row[i]));
    } else {
      // Each column is a series of length xs.length
      if (yMat.length !== xs.length) {
        throw new RangeError('interp1d: y axis 0 length must match x.length');
      }
      const nCols = yMat[0].length;
      channels = Array.from({ length: nCols }, (_, col) => order.map((i) => yMat[i][col]));
    }

    const fns = channels.map((ch) => buildSingleInterp1d(xs, ch, kind, boundsError, fillVal));
    const callable = ((xNew: number | SplineVectorInput): number[] | number[][] => {
      if (typeof xNew === 'number') {
        return fns.map((f) => f(xNew));
      }
      const qs = toNumericArray('interp1d', xNew, 'xNew');
      if (normAxis === 1) {
        return fns.map((f) => qs.map(f));
      }
      return qs.map((q) => fns.map((f) => f(q)));
    }) as Interp1dMatrixCallable;
    return callable;
  }

  let ys = toNumericArray('interp1d', y, 'y');
  if (xs.length !== ys.length) {
    throw new RangeError('interp1d: x and y must have the same length');
  }
  assertFiniteArray('interp1d', ys, 'y');

  if (!assumeSorted) {
    const order = xs.map((_, i) => i);
    order.sort((a, b) => xs[a] - xs[b]);
    xs = order.map((i) => xs[i]);
    ys = order.map((i) => ys[i]);
  }
  assertStrictIncreasing('interp1d', xs, 2, 'x');

  const evalOne = buildSingleInterp1d(xs, ys, kind, boundsError, fillVal);
  const callable = ((xNew: number | SplineVectorInput): number | number[] => {
    if (typeof xNew === 'number') return evalOne(xNew);
    const qs = toNumericArray('interp1d', xNew, 'xNew');
    return qs.map(evalOne);
  }) as Interp1dCallable;
  return callable;
}

/**
 * 1-D periodic Fourier interpolation (MATLAB `interpft`).
 *
 * Resamples a periodic sequence `x` of length `m` to length `n` via the DFT by
 * zero-padding (when `n > m`) or truncating (when `n < m`) the Fourier spectrum,
 * splitting the Nyquist bin symmetrically when `m` is even.
 *
 * @param x - Periodic input samples (length `m >= 1`)
 * @param n - Desired output length (`n >= 1`)
 * @returns Interpolated real sequence of length `n`
 *
 * @example
 * const t = [0, 1, 2, 3].map((k) => Math.sin((2 * Math.PI * k) / 4));
 * interpft(t, 8); // sin(2*pi*k/8) for k=0..7
 */
export function interpft(x: SplineVectorInput, n: number): number[] {
  const xs = toNumericArray('interpft', x, 'x');
  if (xs.length === 0) {
    throw new RangeError('interpft: input vector x must be non-empty');
  }
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) {
    throw new RangeError('interpft: output length n must be a positive integer');
  }
  assertFiniteArray('interpft', xs, 'x');

  const m = xs.length;
  if (n === m) return [...xs];
  if (m === 1) return new Array<number>(n).fill(xs[0]);

  const spec = fftExactFloat64(Float64Array.from(xs), undefined, false);
  const outRe = new Float64Array(n);
  const outIm = new Float64Array(n);

  const nyq = Math.floor((Math.min(m, n) + 1) / 2);
  // Copy DC and positive frequencies 0 .. nyq - 1
  for (let k = 0; k < nyq; k++) {
    outRe[k] = spec.real[k];
    outIm[k] = spec.imag[k];
  }
  // Copy negative frequencies
  for (let k = 1; k < nyq; k++) {
    outRe[n - k] = spec.real[m - k];
    outIm[n - k] = spec.imag[m - k];
  }

  // Handle exact Nyquist component when min(m, n) is even
  if (m % 2 === 0 && n > m) {
    const half = m / 2;
    outRe[half] = 0.5 * spec.real[half];
    outIm[half] = 0.5 * spec.imag[half];
    outRe[n - half] = 0.5 * spec.real[half];
    outIm[n - half] = 0.5 * spec.imag[half];
  } else if (n % 2 === 0 && n < m) {
    const half = n / 2;
    outRe[half] = spec.real[half] + spec.real[m - half];
    outIm[half] = 0;
  }

  const inv = fftExactFloat64(outRe, outIm, true);
  const scale = n / m;
  const result = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    result[i] = inv.real[i] * scale;
  }
  return result;
}
