/**
 * Vector- and array-valued adaptive quadrature (`quadVec`), MATLAB-compatible `integral`,
 * and Gauss-Kronrod `quadgk`.
 *
 * - {@link quadVec}: mirrors `scipy.integrate.quad_vec`, supporting scalar, 1-D, or arbitrary
 *   N-D array-valued integrands, finite or infinite limits, interior breakpoints (`points`),
 *   selectable `'gk21'` / `'gk15'` / `'trapezoid'` panel rules, `'2'` or `'max'` error norms,
 *   and optional `fullOutput` diagnostics.
 * - {@link integral}: mirrors MATLAB `integral(fun, xmin, xmax)` with `absTol`, `relTol`,
 *   `waypoints`, `arrayValued`, and infinite bounds, returning the integrated value directly.
 * - {@link quadgk}: mirrors MATLAB `quadgk(fun, a, b)` with `absTol`, `relTol`, `waypoints`,
 *   `maxIntervalCount`, and infinite bounds, returning `{ value, error, converged }`.
 *
 * @packageDocumentation
 */

import {
  assertAllowedKeys,
  fromFlatND,
  isNDArrayLike,
  toFlatND,
  type NDNumericArray,
  type NDNumericInput,
} from '../differentiation/nd-array-utils.js';
import {
  errorNorm,
  GK15_RULE,
  GK21_RULE,
  makeIntervalTransform,
  MaxHeap,
  normalizeBreakpoints,
  type GaussKronrodRule,
} from './kronrod-rules.js';

/** Return value allowed from an integrand passed to {@link quadVec} or {@link integral}. */
export type QuadVecOutput = number | NDNumericInput;

/** Panel rule supported by {@link quadVec}. */
export type QuadVecRule = 'gk21' | 'gk15' | 'trapezoid';

/** Error norm used by {@link quadVec} to measure vector-valued panel errors. */
export type QuadVecNorm = '2' | 'max';

/** Options for {@link quadVec}. */
export interface QuadVecOptions {
  /** Absolute error tolerance (default `1e-200`, matching `scipy.integrate.quad_vec`). */
  epsabs?: number;
  /** Alias for `epsabs`. */
  atol?: number;
  /** Relative error tolerance (default `1e-8`, matching `scipy.integrate.quad_vec`). */
  epsrel?: number;
  /** Alias for `epsrel`. */
  tol?: number;
  /** Norm for vector error estimates: `'2'` (Euclidean, default) or `'max'` (L-infinity). */
  norm?: QuadVecNorm;
  /** Maximum number of subintervals (default `10000`). */
  limit?: number;
  /** Interior breakpoints where the integration domain is split before adaptation. */
  points?: readonly number[];
  /** Panel rule: `'gk21'` (default finite), `'gk15'` (default infinite), or `'trapezoid'`. */
  quadrature?: QuadVecRule;
  /** When `true`, include `neval`, `status`, `intervals`, `integrals`, and `errors` in the result. */
  fullOutput?: boolean;
}

/** Result returned by {@link quadVec}. */
export interface QuadVecResult<T = NDNumericArray> {
  /** Estimated integral in the same scalar or N-D array shape returned by `f`. */
  value: T;
  /** Estimated error in the requested norm (`'2'` or `'max'`). */
  error: number;
  /** True when integration achieved the requested tolerance with finite values. */
  converged: boolean;
  /** Total integrand evaluations (present when `fullOutput: true`). */
  neval?: number;
  /** Convergence status code: `0` success, `1` limit reached, `2` roundoff/non-finite (`fullOutput: true`). */
  status?: 0 | 1 | 2;
  /** Final subinterval endpoints in the transformed domain (`fullOutput: true`). */
  intervals?: [number, number][];
  /** Per-subinterval integral estimates (`fullOutput: true`). */
  integrals?: T[];
  /** Per-subinterval error norms (`fullOutput: true`). */
  errors?: number[];
}

/** Options for MATLAB-compatible {@link integral}. */
export interface IntegralOptions {
  /** Absolute error tolerance (default `1e-10`). */
  absTol?: number;
  /** Relative error tolerance (default `1e-10`). */
  relTol?: number;
  /** Interior breakpoints along the integration path. */
  waypoints?: readonly number[];
  /** Treat the integrand as array-valued (auto-detected even when omitted). */
  arrayValued?: boolean;
  /** Maximum number of adaptive subintervals (default `10000`). */
  maxPanels?: number;
}

/** Options for MATLAB-compatible {@link quadgk}. */
export interface QuadgkOptions {
  /** Absolute error tolerance (default `1e-10`). */
  absTol?: number;
  /** Relative error tolerance (default `1e-10`). */
  relTol?: number;
  /** Interior breakpoints along the integration path. */
  waypoints?: readonly number[];
  /** Maximum number of subintervals (default `650`, matching MATLAB `MaxIntervalCount`). */
  maxIntervalCount?: number;
}

const QUAD_VEC_KEYS: ReadonlySet<string> = new Set([
  'epsabs',
  'atol',
  'epsrel',
  'tol',
  'norm',
  'limit',
  'points',
  'quadrature',
  'fullOutput',
]);

const INTEGRAL_KEYS: ReadonlySet<string> = new Set([
  'absTol',
  'relTol',
  'waypoints',
  'arrayValued',
  'maxPanels',
]);

const QUADGK_KEYS: ReadonlySet<string> = new Set([
  'absTol',
  'relTol',
  'waypoints',
  'maxIntervalCount',
]);

interface VecPanel {
  a: number;
  b: number;
  val: Float64Array;
  errVec: Float64Array;
  errNorm: number;
  priority: number;
}

/** Coerce a single integrand evaluation into a flat Float64Array and validate consistent shape. */
function coerceSample(
  fnName: string,
  raw: unknown,
  expectedShape: number[] | null
): { flat: Float64Array; shape: number[] } {
  if (typeof raw === 'number') {
    if (expectedShape !== null && expectedShape.length !== 0) {
      throw new TypeError(`${fnName}: integrand returned a scalar where an array was expected`);
    }
    const flat = new Float64Array(1);
    flat[0] = raw;
    return { flat, shape: [] };
  }
  if (isNDArrayLike(raw)) {
    const flatNd = toFlatND(fnName, raw);
    if (expectedShape !== null) {
      if (flatNd.shape.length !== expectedShape.length) {
        throw new RangeError(`${fnName}: integrand returned inconsistent array shapes`);
      }
      for (let i = 0; i < expectedShape.length; i++) {
        if (flatNd.shape[i] !== expectedShape[i]) {
          throw new RangeError(`${fnName}: integrand returned inconsistent array shapes`);
        }
      }
    }
    return { flat: flatNd.data, shape: flatNd.shape };
  }
  throw new TypeError(`${fnName}: integrand must return a number or numeric array`);
}

function evalVecGK(
  fnName: string,
  rule: GaussKronrodRule,
  evalFn: (u: number) => unknown,
  a: number,
  b: number,
  shapeBox: { shape: number[] | null },
  norm: QuadVecNorm
): { val: Float64Array; errVec: Float64Array; errNorm: number; neval: number } {
  const half = 0.5 * (b - a);
  const mid = 0.5 * (a + b);
  const { order, nodes, kronrodWeights, gaussWeights } = rule;

  const first = coerceSample(fnName, evalFn(mid + half * nodes[0]), shapeBox.shape);
  if (shapeBox.shape === null) shapeBox.shape = first.shape;
  const len = first.flat.length;

  const kAcc = new Float64Array(len);
  const gAcc = new Float64Array(len);
  const wk0 = kronrodWeights[0];
  const wg0 = gaussWeights[0];
  for (let j = 0; j < len; j++) {
    kAcc[j] = wk0 * first.flat[j];
    if (wg0 !== 0) gAcc[j] = wg0 * first.flat[j];
  }

  for (let i = 1; i < order; i++) {
    const sample = coerceSample(fnName, evalFn(mid + half * nodes[i]), shapeBox.shape);
    const wk = kronrodWeights[i];
    const wg = gaussWeights[i];
    for (let j = 0; j < len; j++) {
      kAcc[j] += wk * sample.flat[j];
      if (wg !== 0) gAcc[j] += wg * sample.flat[j];
    }
  }

  const errVec = new Float64Array(len);
  for (let j = 0; j < len; j++) {
    kAcc[j] *= half;
    errVec[j] = Math.abs(kAcc[j] - half * gAcc[j]);
  }
  return { val: kAcc, errVec, errNorm: errorNorm(errVec, norm), neval: order };
}

/** Composite 2-panel vs 1-panel trapezoid rule for `quadrature: 'trapezoid'`. */
function evalVecTrapezoid(
  fnName: string,
  evalFn: (u: number) => unknown,
  a: number,
  b: number,
  shapeBox: { shape: number[] | null },
  norm: QuadVecNorm
): { val: Float64Array; errVec: Float64Array; errNorm: number; neval: number } {
  const h = b - a;
  const mid = 0.5 * (a + b);
  const s0 = coerceSample(fnName, evalFn(a), shapeBox.shape);
  if (shapeBox.shape === null) shapeBox.shape = s0.shape;
  const s1 = coerceSample(fnName, evalFn(mid), shapeBox.shape);
  const s2 = coerceSample(fnName, evalFn(b), shapeBox.shape);
  const len = s0.flat.length;

  const val = new Float64Array(len);
  const errVec = new Float64Array(len);
  for (let j = 0; j < len; j++) {
    const coarse = 0.5 * h * (s0.flat[j] + s2.flat[j]);
    const fine = 0.25 * h * (s0.flat[j] + 2 * s1.flat[j] + s2.flat[j]);
    // Richardson extrapolation (Simpson) as value and |fine - coarse|/3 as error estimate
    val[j] = fine + (fine - coarse) / 3;
    errVec[j] = Math.abs(fine - coarse) / 3;
  }
  return { val, errVec, errNorm: errorNorm(errVec, norm), neval: 3 };
}

/**
 * Adaptive integration of a scalar- or array-valued function `f(x)` over `[a, b]`.
 *
 * Mirrors `scipy.integrate.quad_vec`: uses global adaptive subdivision (max-heap by panel error
 * norm) with 21-point Gauss-Kronrod (`'gk21'`, default for finite intervals), 15-point
 * Gauss-Kronrod (`'gk15'`, default for infinite intervals), or `'trapezoid'` panels.
 *
 * @param f - Function returning a scalar number or rectangular numeric array
 * @param a - Lower integration limit (finite or `±Infinity`)
 * @param b - Upper integration limit (finite or `±Infinity`)
 * @param opts - Optional tolerance, norm, rule, breakpoint, and diagnostic settings
 * @returns Estimated integral, error norm, convergence flag, and optional `fullOutput` info
 * @throws TypeError on invalid argument types or unknown option keys
 * @throws RangeError on NaN limits, equal infinite limits, or inconsistent array shapes
 *
 * @example
 * quadVec((x) => [x, x * x], 0, 1).value // => [0.5, 0.3333333333333333]
 */
export function quadVec(
  f: (x: number) => number,
  a: number,
  b: number,
  opts?: QuadVecOptions
): QuadVecResult<number>;
export function quadVec(
  f: (x: number) => readonly number[] | Float64Array,
  a: number,
  b: number,
  opts?: QuadVecOptions
): QuadVecResult<number[]>;
export function quadVec(
  f: (x: number) => QuadVecOutput,
  a: number,
  b: number,
  opts?: QuadVecOptions
): QuadVecResult<NDNumericArray>;
export function quadVec(
  f: (x: number) => QuadVecOutput,
  a: number,
  b: number,
  opts: QuadVecOptions = {}
): QuadVecResult<NDNumericArray> {
  if (typeof f !== 'function') {
    throw new TypeError('quadVec: integrand f must be a function');
  }
  assertAllowedKeys('quadVec', opts, QUAD_VEC_KEYS);

  const transform = makeIntervalTransform('quadVec', a, b);
  const epsabs = opts.epsabs ?? opts.atol ?? 1e-200;
  const epsrel = opts.epsrel ?? opts.tol ?? 1e-8;
  const norm: QuadVecNorm = opts.norm ?? '2';
  const limit = opts.limit ?? 10000;
  const quadrature: QuadVecRule = opts.quadrature ?? (transform.isInfinite ? 'gk15' : 'gk21');
  const fullOutput = opts.fullOutput ?? false;

  if (typeof epsabs !== 'number' || !Number.isFinite(epsabs) || epsabs < 0) {
    throw new RangeError('quadVec: epsabs must be a finite non-negative number');
  }
  if (typeof epsrel !== 'number' || !Number.isFinite(epsrel) || epsrel < 0) {
    throw new RangeError('quadVec: epsrel must be a finite non-negative number');
  }
  if (norm !== '2' && norm !== 'max') {
    throw new TypeError(`quadVec: norm must be '2' or 'max', got "${String(norm)}"`);
  }
  if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1) {
    throw new RangeError('quadVec: limit must be a positive integer');
  }
  if (quadrature !== 'gk21' && quadrature !== 'gk15' && quadrature !== 'trapezoid') {
    throw new TypeError(
      `quadVec: quadrature must be 'gk21', 'gk15', or 'trapezoid', got "${String(quadrature)}"`
    );
  }

  // Degenerate zero-width interval [a, a]
  if (transform.uMin === transform.uMax) {
    const probe = coerceSample('quadVec', f(a), null);
    const zeros = new Float64Array(probe.flat.length);
    const value = fromFlatND(zeros, probe.shape);
    if (!fullOutput) return { value, error: 0, converged: true };
    return {
      value,
      error: 0,
      converged: true,
      neval: 1,
      status: 0,
      intervals: [],
      integrals: [],
      errors: [],
    };
  }

  const origLo = Math.min(a, b);
  const origHi = Math.max(a, b);
  const rawPts =
    opts.points !== undefined ? normalizeBreakpoints('quadVec', opts.points, origLo, origHi) : [];
  const uEdges: number[] = [transform.uMin];
  for (const px of rawPts) {
    const u = transform.toU(px);
    if (u > transform.uMin && u < transform.uMax) uEdges.push(u);
  }
  uEdges.push(transform.uMax);
  uEdges.sort((x, y) => x - y);

  // Deduplicate mapped edges
  const edges: number[] = [];
  for (let i = 0; i < uEdges.length; i++) {
    if (i === 0 || uEdges[i] !== uEdges[i - 1]) edges.push(uEdges[i]);
  }

  // Transformed integrand scaling each component by the Jacobian.
  const evalTransformed = (u: number): unknown => {
    const x = transform.toX(u);
    const jac = transform.jacobian(u);
    const raw = f(x);
    if (typeof raw === 'number') return raw * jac;
    if (isNDArrayLike(raw)) {
      const flat = toFlatND('quadVec', raw);
      for (let i = 0; i < flat.data.length; i++) flat.data[i] *= jac;
      return fromFlatND(flat.data, flat.shape);
    }
    throw new TypeError('quadVec: integrand must return a number or numeric array');
  };

  const shapeBox: { shape: number[] | null } = { shape: null };
  const rule = quadrature === 'gk15' ? GK15_RULE : GK21_RULE;
  const evalPanel = (u0: number, u1: number) =>
    quadrature === 'trapezoid'
      ? evalVecTrapezoid('quadVec', evalTransformed, u0, u1, shapeBox, norm)
      : evalVecGK('quadVec', rule, evalTransformed, u0, u1, shapeBox, norm);

  const heap = new MaxHeap<VecPanel>();
  let neval = 0;
  let totalVal: Float64Array | null = null;
  let totalErrVec: Float64Array | null = null;

  for (let i = 0; i < edges.length - 1; i++) {
    const r = evalPanel(edges[i], edges[i + 1]);
    neval += r.neval;
    if (totalVal === null || totalErrVec === null) {
      totalVal = new Float64Array(r.val.length);
      totalErrVec = new Float64Array(r.val.length);
    }
    for (let j = 0; j < r.val.length; j++) {
      totalVal[j] += r.val[j];
      totalErrVec[j] += r.errVec[j];
    }
    heap.push({
      a: edges[i],
      b: edges[i + 1],
      val: r.val,
      errVec: r.errVec,
      errNorm: r.errNorm,
      priority: Number.isNaN(r.errNorm) ? Infinity : r.errNorm,
    });
  }

  const finalVal = totalVal ?? new Float64Array(1);
  const finalErrVec = totalErrVec ?? new Float64Array(1);
  let subdivisions = edges.length - 1;
  let status: 0 | 1 | 2 = 0;
  let converged = false;

  while (true) {
    const curErr = errorNorm(finalErrVec, norm);
    const curValNorm = errorNorm(finalVal, norm);
    if (!Number.isFinite(curValNorm) || !Number.isFinite(curErr)) {
      status = 2;
      converged = false;
      break;
    }
    const tol = Math.max(epsabs, epsrel * curValNorm);
    if (curErr <= tol) {
      status = 0;
      converged = true;
      break;
    }
    if (subdivisions >= limit) {
      status = 1;
      converged = false;
      break;
    }
    const worst = heap.pop();
    if (!worst) break;
    const mid = 0.5 * (worst.a + worst.b);
    if (mid <= worst.a || mid >= worst.b) {
      heap.push(worst);
      status = 2;
      converged = false;
      break;
    }
    const left = evalPanel(worst.a, mid);
    const right = evalPanel(mid, worst.b);
    neval += left.neval + right.neval;
    for (let j = 0; j < finalVal.length; j++) {
      finalVal[j] += left.val[j] + right.val[j] - worst.val[j];
      finalErrVec[j] += left.errVec[j] + right.errVec[j] - worst.errVec[j];
    }
    heap.push({
      a: worst.a,
      b: mid,
      val: left.val,
      errVec: left.errVec,
      errNorm: left.errNorm,
      priority: Number.isNaN(left.errNorm) ? Infinity : left.errNorm,
    });
    heap.push({
      a: mid,
      b: worst.b,
      val: right.val,
      errVec: right.errVec,
      errNorm: right.errNorm,
      priority: Number.isNaN(right.errNorm) ? Infinity : right.errNorm,
    });
    subdivisions++;
  }

  const shape = shapeBox.shape ?? [];
  const value = fromFlatND(finalVal, shape);
  const finalError = errorNorm(finalErrVec, norm);

  if (!fullOutput) {
    return { value, error: finalError, converged };
  }

  const panels = heap.toArray();
  const intervals: [number, number][] = panels.map((p) => [p.a, p.b]);
  const integrals: NDNumericArray[] = panels.map((p) => fromFlatND(p.val, shape));
  const errors: number[] = panels.map((p) => p.errNorm);
  return {
    value,
    error: finalError,
    converged,
    neval,
    status,
    intervals,
    integrals,
    errors,
  };
}

/**
 * MATLAB-compatible adaptive numerical integration `integral(fun, xmin, xmax, opts?)`.
 *
 * Supports finite or infinite limits, interior `waypoints`, and scalar or array-valued
 * integrands (`arrayValued` is also auto-detected when `fun` returns an array).
 *
 * @param f - Function to integrate (scalar or array-valued)
 * @param xmin - Lower integration limit (finite or `±Infinity`)
 * @param xmax - Upper integration limit (finite or `±Infinity`)
 * @param opts - Optional `{ absTol, relTol, waypoints, arrayValued, maxPanels }`
 * @returns Approximate definite integral (scalar number or matching N-D array)
 * @throws TypeError on invalid argument types or unknown option keys
 * @throws RangeError on NaN limits or non-finite improper integral estimates
 *
 * @example
 * integral((x) => Math.exp(-x * x), -Infinity, Infinity) // => ~sqrt(pi)
 * integral((x) => [x, x * x], 0, 1)                      // => [0.5, 0.3333333333333333]
 */
export function integral(
  f: (x: number) => number,
  xmin: number,
  xmax: number,
  opts?: IntegralOptions
): number;
export function integral(
  f: (x: number) => readonly number[] | Float64Array,
  xmin: number,
  xmax: number,
  opts?: IntegralOptions
): number[];
export function integral(
  f: (x: number) => QuadVecOutput,
  xmin: number,
  xmax: number,
  opts?: IntegralOptions
): NDNumericArray;
export function integral(
  f: (x: number) => QuadVecOutput,
  xmin: number,
  xmax: number,
  opts: IntegralOptions = {}
): NDNumericArray {
  if (typeof f !== 'function') {
    throw new TypeError('integral: integrand f must be a function');
  }
  assertAllowedKeys('integral', opts, INTEGRAL_KEYS);
  const absTol = opts.absTol ?? 1e-10;
  const relTol = opts.relTol ?? 1e-10;
  const maxPanels = opts.maxPanels ?? 10000;
  const res = quadVec(f, xmin, xmax, {
    epsabs: absTol,
    epsrel: relTol,
    limit: maxPanels,
    points: opts.waypoints,
  });
  if ((!Number.isFinite(xmin) || !Number.isFinite(xmax)) && !Number.isFinite(res.error)) {
    throw new RangeError('integral: the improper integral estimate is not finite');
  }
  return res.value;
}

/**
 * MATLAB-compatible Gauss-Kronrod adaptive quadrature `quadgk(fun, a, b, opts?)`.
 *
 * Uses G7-K15 adaptive quadrature with support for infinite bounds, endpoint singularities,
 * and interior `waypoints`.
 *
 * @param f - Scalar integrand function
 * @param a - Lower integration limit (finite or `±Infinity`)
 * @param b - Upper integration limit (finite or `±Infinity`)
 * @param opts - Optional `{ absTol, relTol, waypoints, maxIntervalCount }`
 * @returns `{ value, error, converged }`
 * @throws TypeError on invalid argument types or unknown option keys
 * @throws RangeError on NaN limits or equal infinite limits
 *
 * @example
 * quadgk((x) => Math.exp(-x * x), -Infinity, Infinity).value // => ~sqrt(pi)
 */
export function quadgk(
  f: (x: number) => number,
  a: number,
  b: number,
  opts: QuadgkOptions = {}
): { value: number; error: number; converged: boolean } {
  if (typeof f !== 'function') {
    throw new TypeError('quadgk: integrand f must be a function');
  }
  assertAllowedKeys('quadgk', opts, QUADGK_KEYS);
  const absTol = opts.absTol ?? 1e-10;
  const relTol = opts.relTol ?? 1e-10;
  const maxIntervalCount = opts.maxIntervalCount ?? 650;
  const res = quadVec(f, a, b, {
    epsabs: absTol,
    epsrel: relTol,
    limit: maxIntervalCount,
    points: opts.waypoints,
    quadrature: 'gk15',
  });
  return { value: res.value, error: res.error, converged: res.converged };
}
