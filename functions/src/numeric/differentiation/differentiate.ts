/**
 * High-accuracy numerical differentiation: Ridders' extrapolation for any derivative order
 * (`riddersDerivative`) and SciPy-compatible `scipy.differentiate` (`differentiate`,
 * `differentiateJacobian`, `differentiateHessian`).
 *
 * - {@link riddersDerivative}: Ridders (1982) polynomial Richardson extrapolation built on
 *   Fornberg's finite-difference weights (`finiteDifferenceCoefficients`), supporting any
 *   derivative order `n >= 1`, central or one-sided stencils, and automatic roundoff cutoff.
 * - {@link differentiate}: mirrors `scipy.differentiate.derivative(f, x, ...)`, supporting
 *   scalar or array evaluation points, configurable accuracy `order` (default 8),
 *   `initialStep`, `stepFactor`, `stepDirection`, `maxiter`, and `rtol`/`atol` tolerances.
 * - {@link differentiateJacobian} / {@link differentiateHessian}: adaptive Richardson-extrapolated
 *   Jacobian and Hessian matching `scipy.differentiate.jacobian` and `scipy.differentiate.hessian`.
 *
 * @packageDocumentation
 */

import { assertAllowedKeys } from './nd-array-utils.js';
import { finiteDifferenceCoefficients } from '../root-finding/finite-differences.js';

/** Options for {@link riddersDerivative}. */
export interface RiddersDerivativeOptions {
  /** Derivative order `n >= 1` (positive integer, default `1`). */
  order?: number;
  /** Initial step size `h > 0` (defaults to an order-scaled heuristic). */
  h?: number;
  /** Geometric step-reduction factor `> 1` between tableau rows (default `1.4`). */
  stepFactor?: number;
  /** Maximum number of Richardson tableau rows (default `10`). */
  maxIter?: number;
  /** Relative error tolerance (default `1e-10`). */
  tol?: number;
  /** Absolute error tolerance (default `1e-12`). */
  atol?: number;
  /** Stencil direction: `0` central (default), `+1` forward, `-1` backward. */
  direction?: -1 | 0 | 1;
}

/** Result returned by {@link riddersDerivative}. */
export interface RiddersDerivativeResult {
  /** Estimated `n`-th derivative `f^{(n)}(x)`. */
  value: number;
  /** Estimated absolute error from the Richardson extrapolation tableau. */
  error: number;
  /** True when the requested tolerance was achieved with finite values. */
  converged: boolean;
  /** Total calls to `f` performed. */
  nfev: number;
}

/** Options for {@link differentiate}, mirroring `scipy.differentiate.derivative`. */
export interface DifferentiateOptions {
  /** Relative error tolerance (default `sqrt(eps) ≈ 1.4901161193847656e-8`). */
  rtol?: number;
  /** Absolute error tolerance (default `Number.MIN_VALUE`, matching SciPy). */
  atol?: number;
  /** Optional `{ rtol?, atol? }` object matching SciPy's `tolerances` dictionary. */
  tolerances?: { rtol?: number; atol?: number };
  /** Maximum number of step-reduction iterations (default `10`). */
  maxiter?: number;
  /** Finite-difference accuracy order (positive integer, default `8`; odd rounded up for central). */
  order?: number;
  /** Initial step size `> 0` (default `0.5`). */
  initialStep?: number;
  /** Factor `> 1` by which the step shrinks each iteration (default `2.0`). */
  stepFactor?: number;
  /** Stencil direction: `0` central (default), `> 0` forward, `< 0` backward. */
  stepDirection?: number;
  /** Derivative order `n >= 1` (default `1`). */
  n?: number;
}

/** Result returned by {@link differentiate} for a scalar `x` or array `x`. */
export interface DifferentiateResult<T = number> {
  /** Estimated derivative value(s). */
  df: T;
  /** Estimated absolute error(s). */
  error: T;
  /** Convergence flag(s). */
  success: T extends number ? boolean : boolean[];
  /** Status code(s): `0` converged, `-2` maxiter reached, `-3` non-finite, `-4` error increased. */
  status: T extends number ? number : number[];
  /** Number of iterations performed. */
  nit: T extends number ? number : number[];
  /** Number of function evaluations performed. */
  nfev: T extends number ? number : number[];
  /** Evaluation point(s). */
  x: T;
}

/** Result returned by {@link differentiateJacobian} and {@link differentiateHessian}. */
export interface DifferentiateMatrixResult {
  /** Estimated Jacobian or Hessian matrix. */
  df: number[][];
  /** Elementwise absolute error estimates. */
  error: number[][];
  /** True when every entry converged within tolerance. */
  success: boolean;
  /** Total calls to `f` performed. */
  nfev: number;
}

const RIDDERS_KEYS: ReadonlySet<string> = new Set([
  'order',
  'h',
  'stepFactor',
  'maxIter',
  'tol',
  'atol',
  'direction',
]);

const DIFF_KEYS: ReadonlySet<string> = new Set([
  'rtol',
  'atol',
  'tolerances',
  'maxiter',
  'order',
  'initialStep',
  'stepFactor',
  'stepDirection',
  'n',
]);

const SQRT_EPS = Math.sqrt(Number.EPSILON);

/** Build integer stencil offsets and exact Fornberg weights for derivative `derivOrder` and accuracy `accOrder`. */
function buildStencil(
  derivOrder: number,
  accOrder: number,
  direction: -1 | 0 | 1
): { offsets: number[]; weights: number[]; isSymmetric: boolean } {
  if (direction === 0) {
    // Symmetric central stencil: need at least derivOrder + accOrder - (derivOrder % 2 === 0 ? 1 : 0) points,
    // rounded so the stencil is symmetric [-r, ..., r].
    const evenAcc = accOrder % 2 === 0 ? accOrder : accOrder + 1;
    const minRadius = Math.floor((derivOrder - 1) / 2) + evenAcc / 2;
    const r = Math.max(1, minRadius);
    const offsets: number[] = [];
    for (let k = -r; k <= r; k++) {
      offsets.push(k);
    }
    const weights = finiteDifferenceCoefficients(derivOrder, offsets);
    // Drop exact zero center weight for odd derivatives to save a function evaluation.
    if (derivOrder % 2 === 1) {
      const keptOffsets: number[] = [];
      const keptWeights: number[] = [];
      for (let i = 0; i < offsets.length; i++) {
        if (offsets[i] !== 0) {
          keptOffsets.push(offsets[i]);
          keptWeights.push(weights[i]);
        }
      }
      return { offsets: keptOffsets, weights: keptWeights, isSymmetric: true };
    }
    return { offsets, weights, isSymmetric: true };
  }

  const sign = direction > 0 ? 1 : -1;
  const count = derivOrder + Math.max(1, accOrder);
  const offsets: number[] = [];
  for (let k = 0; k < count; k++) {
    offsets.push(sign * k);
  }
  const weights = finiteDifferenceCoefficients(derivOrder, offsets);
  return { offsets, weights, isSymmetric: false };
}

/** Core Richardson/Ridders table evaluation at a single scalar `x`. */
function runExtrapolatedDerivative(
  f: (x: number) => number,
  x: number,
  derivOrder: number,
  accOrder: number,
  h0: number,
  stepFactor: number,
  maxIter: number,
  rtol: number,
  atol: number,
  direction: -1 | 0 | 1,
  spanInitialStep: boolean = false
): {
  df: number;
  error: number;
  success: boolean;
  status: number;
  nit: number;
  nfev: number;
} {
  if (!Number.isFinite(x)) {
    return { df: NaN, error: NaN, success: false, status: -3, nit: 0, nfev: 0 };
  }

  const { offsets, weights, isSymmetric } = buildStencil(derivOrder, accOrder, direction);
  let maxAbsOffset = 1;
  for (let i = 0; i < offsets.length; i++) {
    const a = Math.abs(offsets[i]);
    if (a > maxAbsOffset) maxAbsOffset = a;
  }
  const needsCenter = offsets.includes(0);
  let fCenter = 0;
  let nfev = 0;
  if (needsCenter) {
    fCenter = f(x);
    nfev++;
    if (!Number.isFinite(fCenter)) {
      return { df: NaN, error: NaN, success: false, status: -3, nit: 0, nfev };
    }
  }

  const evalStencil = (h: number): number => {
    let acc = 0;
    for (let i = 0; i < offsets.length; i++) {
      const off = offsets[i];
      const fx = off === 0 ? fCenter : f(x + off * h);
      if (off !== 0) nfev++;
      acc += weights[i] * fx;
    }
    return acc / Math.pow(h, derivOrder);
  };

  // Error expansion starts at h^p0 with step between successive Richardson powers dp:
  // - Symmetric central stencil of accuracy accOrder: p0 = evenAcc, dp = 2
  // - One-sided stencil of accuracy accOrder: p0 = accOrder, dp = 1
  const p0 = isSymmetric ? (accOrder % 2 === 0 ? accOrder : accOrder + 1) : Math.max(1, accOrder);
  const dp = isSymmetric ? 2 : 1;

  const table: number[][] = [];
  let h = spanInitialStep ? h0 / maxAbsOffset : h0;
  let bestVal = NaN;
  let bestErr = Infinity;
  let status = -2;
  let nit = 0;

  for (let iter = 0; iter < maxIter; iter++) {
    nit = iter + 1;
    const est = evalStencil(h);
    if (!Number.isFinite(est)) {
      if (table.length > 0) {
        status = -3;
        break;
      }
      // Shrink step if the initial stencil stepped outside the function's domain (e.g. log near 0).
      status = -3;
      h /= stepFactor;
      if (h === 0) break;
      continue;
    }

    const i = table.length;
    const row: number[] = new Array<number>(i + 1);
    row[0] = est;
    table.push(row);

    if (i === 0) {
      bestVal = est;
      bestErr = Infinity;
    } else {
      let rowBestErr = Infinity;
      let rowBestVal = est;
      for (let j = 1; j <= i; j++) {
        const power = p0 + (j - 1) * dp;
        const fac = Math.pow(stepFactor, power);
        row[j] = (fac * row[j - 1] - table[i - 1][j - 1]) / (fac - 1);
        const err = Math.max(Math.abs(row[j] - row[j - 1]), Math.abs(row[j] - table[i - 1][j - 1]));
        if (Number.isFinite(err) && err < rowBestErr) {
          rowBestErr = err;
          rowBestVal = row[j];
        }
      }
      // Also compare direct step difference row[0] vs prev row[0]
      const directErr = Math.abs(row[0] - table[i - 1][0]);
      if (Number.isFinite(directErr) && directErr < rowBestErr) {
        rowBestErr = directErr;
        rowBestVal = row[0];
      }

      if (rowBestErr <= bestErr) {
        bestErr = rowBestErr;
        bestVal = rowBestVal;
      }

      const tol = atol + rtol * Math.abs(bestVal);
      if (bestErr <= tol) {
        status = 0;
        break;
      }

      // Classic Ridders roundoff guard: stop if highest-order diagonal jumps by > 2 * bestErr
      if (i >= 2 && Math.abs(row[i] - table[i - 1][i - 1]) > 2 * bestErr && bestErr < Infinity) {
        status = -4;
        break;
      }
    }

    h /= stepFactor;
    if (h === 0) break;
  }

  const finalSuccess =
    Number.isFinite(bestVal) &&
    Number.isFinite(bestErr) &&
    bestErr <= atol + rtol * Math.abs(bestVal);
  return {
    df: bestVal,
    error: bestErr,
    success: finalSuccess,
    status: finalSuccess ? 0 : status,
    nit,
    nfev,
  };
}

/**
 * Ridders' polynomial-extrapolation numerical derivative of any order `n >= 1`.
 *
 * Uses minimal central (or one-sided) Fornberg finite-difference stencils over geometrically
 * shrinking step sizes `h_k = h / stepFactor^k`, eliminating successive truncation-error
 * powers in a Neville/Richardson tableau and stopping automatically before roundoff grows.
 *
 * @param f - Scalar real function `f(x)`
 * @param x - Point at which to differentiate
 * @param opts - Optional `{ order, h, stepFactor, maxIter, tol, atol, direction }`
 * @returns `{ value, error, converged, nfev }`
 * @throws TypeError on invalid argument types or unknown option keys
 * @throws RangeError on invalid `order`, `h`, `stepFactor`, `maxIter`, or `direction`
 *
 * @example
 * riddersDerivative(Math.sin, 0.5).value                // => ~cos(0.5)
 * riddersDerivative(Math.exp, 1, { order: 4 }).value    // => ~Math.E
 */
export function riddersDerivative(
  f: (x: number) => number,
  x: number,
  opts: RiddersDerivativeOptions = {}
): RiddersDerivativeResult {
  if (typeof f !== 'function') {
    throw new TypeError('riddersDerivative: f must be a function');
  }
  if (typeof x !== 'number') {
    throw new TypeError('riddersDerivative: x must be a number');
  }
  assertAllowedKeys('riddersDerivative', opts, RIDDERS_KEYS);

  const derivOrder = opts.order ?? 1;
  const stepFactor = opts.stepFactor ?? 1.4;
  const maxIter = opts.maxIter ?? 10;
  const tol = opts.tol ?? 1e-10;
  const atol = opts.atol ?? 1e-12;
  const direction = opts.direction ?? 0;

  if (typeof derivOrder !== 'number' || !Number.isInteger(derivOrder) || derivOrder < 1) {
    throw new RangeError('riddersDerivative: order must be a positive integer');
  }
  if (typeof stepFactor !== 'number' || !Number.isFinite(stepFactor) || stepFactor <= 1) {
    throw new RangeError('riddersDerivative: stepFactor must be > 1');
  }
  if (typeof maxIter !== 'number' || !Number.isInteger(maxIter) || maxIter < 2) {
    throw new RangeError('riddersDerivative: maxIter must be an integer >= 2');
  }
  if (direction !== -1 && direction !== 0 && direction !== 1) {
    throw new RangeError('riddersDerivative: direction must be -1, 0, or 1');
  }

  // Default initial step scales gently with derivative order and |x| (using scale 1 for non-finite x).
  const scaleX = Number.isFinite(x) ? Math.max(1, Math.abs(x)) : 1;
  const defaultH = derivOrder === 1 ? 0.1 * scaleX : Math.pow(0.05, 1 / derivOrder) * scaleX;
  const h = opts.h ?? defaultH;
  if (typeof h !== 'number' || !Number.isFinite(h) || h <= 0) {
    throw new RangeError('riddersDerivative: h must be a finite positive number');
  }

  // Minimal 2nd-order central (or 1st-order one-sided) base stencil, matching classic Ridders (1982).
  const baseAcc = direction === 0 ? 2 : 1;
  const res = runExtrapolatedDerivative(
    f,
    x,
    derivOrder,
    baseAcc,
    h,
    stepFactor,
    maxIter,
    tol,
    atol,
    direction,
    false
  );
  return {
    value: res.df,
    error: res.error,
    converged: res.success,
    nfev: res.nfev,
  };
}

/**
 * Adaptive numerical differentiation mirroring `scipy.differentiate.derivative(f, x, ...)`.
 *
 * Evaluates the derivative of `f` at a scalar point `x` or elementwise across an array `x`
 * using high-order Fornberg finite-difference stencils (default accuracy `order = 8`) with
 * Richardson step-reduction refinement up to `maxiter` iterations.
 *
 * @param f - Real scalar function `f(x)`
 * @param x - Evaluation point or array of evaluation points
 * @param opts - Optional `{ rtol, atol, tolerances, maxiter, order, initialStep, stepFactor, stepDirection, n }`
 * @returns `{ df, error, success, status, nit, nfev, x }`
 * @throws TypeError on invalid argument types or unknown option keys
 * @throws RangeError on invalid step, order, tolerance, or iteration settings
 *
 * @example
 * differentiate(Math.sin, 0.5).df         // => ~Math.cos(0.5)
 * differentiate(Math.exp, [0, 1]).df      // => [1, Math.E]
 */
export function differentiate(
  f: (x: number) => number,
  x: number,
  opts?: DifferentiateOptions
): DifferentiateResult<number>;
export function differentiate(
  f: (x: number) => number,
  x: readonly number[] | Float64Array,
  opts?: DifferentiateOptions
): DifferentiateResult<number[]>;
export function differentiate(
  f: (x: number) => number,
  x: number | readonly number[] | Float64Array,
  opts: DifferentiateOptions = {}
): DifferentiateResult<number> | DifferentiateResult<number[]> {
  if (typeof f !== 'function') {
    throw new TypeError('differentiate: f must be a function');
  }
  assertAllowedKeys('differentiate', opts, DIFF_KEYS);
  if (opts.tolerances !== undefined) {
    assertAllowedKeys('differentiate', opts.tolerances, new Set(['rtol', 'atol']));
  }

  const rtol = opts.rtol ?? opts.tolerances?.rtol ?? SQRT_EPS;
  const atol = opts.atol ?? opts.tolerances?.atol ?? Number.MIN_VALUE;
  const maxiter = opts.maxiter ?? 10;
  const order = opts.order ?? 8;
  const initialStep = opts.initialStep ?? 0.5;
  const stepFactor = opts.stepFactor ?? 2.0;
  const rawDir = opts.stepDirection ?? 0;
  const derivOrder = opts.n ?? 1;

  if (typeof rtol !== 'number' || !Number.isFinite(rtol) || rtol < 0) {
    throw new RangeError('differentiate: rtol must be a finite non-negative number');
  }
  if (typeof atol !== 'number' || !Number.isFinite(atol) || atol < 0) {
    throw new RangeError('differentiate: atol must be a finite non-negative number');
  }
  if (typeof maxiter !== 'number' || !Number.isInteger(maxiter) || maxiter < 1) {
    throw new RangeError('differentiate: maxiter must be a positive integer');
  }
  if (typeof order !== 'number' || !Number.isInteger(order) || order < 1) {
    throw new RangeError('differentiate: order must be a positive integer');
  }
  if (typeof initialStep !== 'number' || !Number.isFinite(initialStep) || initialStep <= 0) {
    throw new RangeError('differentiate: initialStep must be a finite positive number');
  }
  if (typeof stepFactor !== 'number' || !Number.isFinite(stepFactor) || stepFactor <= 1) {
    throw new RangeError('differentiate: stepFactor must be > 1');
  }
  if (typeof rawDir !== 'number' || Number.isNaN(rawDir)) {
    throw new TypeError('differentiate: stepDirection must be a number');
  }
  if (typeof derivOrder !== 'number' || !Number.isInteger(derivOrder) || derivOrder < 1) {
    throw new RangeError('differentiate: n must be a positive integer');
  }

  const dir: -1 | 0 | 1 = rawDir === 0 ? 0 : rawDir > 0 ? 1 : -1;

  if (typeof x === 'number') {
    const r = runExtrapolatedDerivative(
      f,
      x,
      derivOrder,
      order,
      initialStep,
      stepFactor,
      maxiter,
      rtol,
      atol,
      dir,
      true
    );
    return { ...r, x };
  }

  if (Array.isArray(x) || x instanceof Float64Array) {
    const xs = Array.from(x);
    const len = xs.length;
    const df = new Array<number>(len);
    const error = new Array<number>(len);
    const success = new Array<boolean>(len);
    const status = new Array<number>(len);
    const nit = new Array<number>(len);
    const nfev = new Array<number>(len);
    for (let i = 0; i < len; i++) {
      if (typeof xs[i] !== 'number') {
        throw new TypeError('differentiate: all elements of x must be numbers');
      }
      const r = runExtrapolatedDerivative(
        f,
        xs[i],
        derivOrder,
        order,
        initialStep,
        stepFactor,
        maxiter,
        rtol,
        atol,
        dir,
        true
      );
      df[i] = r.df;
      error[i] = r.error;
      success[i] = r.success;
      status[i] = r.status;
      nit[i] = r.nit;
      nfev[i] = r.nfev;
    }
    return { df, error, success, status, nit, nfev, x: xs };
  }

  throw new TypeError('differentiate: x must be a number or array of numbers');
}

/**
 * Adaptive numerical Jacobian mirroring `scipy.differentiate.jacobian(f, x, ...)`.
 *
 * Computes `J[i][j] = ∂f_i / ∂x_j` at point `x` using {@link differentiate}.
 *
 * @param f - Vector-valued function `f: R^n -> R^m`
 * @param x - Evaluation point of length `n`
 * @param opts - Optional {@link DifferentiateOptions}
 * @returns `{ df, error, success, nfev }`
 *
 * @example
 * differentiateJacobian((v) => [v[0] * v[1], v[0] ** 2], [2, 3]).df // => [[3, 2], [4, 0]]
 */
export function differentiateJacobian(
  f: (x: number[]) => readonly number[],
  x: readonly number[],
  opts: DifferentiateOptions = {}
): DifferentiateMatrixResult {
  if (typeof f !== 'function') {
    throw new TypeError('differentiateJacobian: f must be a function');
  }
  if (!Array.isArray(x) || !x.every((v) => typeof v === 'number')) {
    throw new TypeError('differentiateJacobian: x must be an array of numbers');
  }
  const n = x.length;
  const f0 = f(x.slice());
  if (!Array.isArray(f0)) {
    throw new TypeError('differentiateJacobian: f must return an array of numbers');
  }
  const m = f0.length;
  const df: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  const error: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  let allSuccess = true;
  let totalNfev = 1;

  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      const r = differentiate(
        (xj) => {
          const pt = x.slice();
          pt[j] = xj;
          return f(pt)[i];
        },
        x[j],
        opts
      );
      df[i][j] = r.df;
      error[i][j] = r.error;
      if (!r.success) allSuccess = false;
      totalNfev += r.nfev;
    }
  }
  return { df, error, success: allSuccess, nfev: totalNfev };
}

/**
 * Adaptive numerical Hessian mirroring `scipy.differentiate.hessian(f, x, ...)`.
 *
 * Computes the symmetric matrix `H[i][j] = ∂²f / (∂x_i ∂x_j)` at point `x` using
 * {@link differentiate}.
 *
 * @param f - Scalar field `f: R^n -> R`
 * @param x - Evaluation point of length `n`
 * @param opts - Optional {@link DifferentiateOptions}
 * @returns `{ df, error, success, nfev }`
 *
 * @example
 * differentiateHessian((v) => v[0] ** 2 + 3 * v[0] * v[1] + 2 * v[1] ** 2, [1, 2]).df
 * // => [[2, 3], [3, 4]]
 */
export function differentiateHessian(
  f: (x: number[]) => number,
  x: readonly number[],
  opts: DifferentiateOptions = {}
): DifferentiateMatrixResult {
  if (typeof f !== 'function') {
    throw new TypeError('differentiateHessian: f must be a function');
  }
  if (!Array.isArray(x) || !x.every((v) => typeof v === 'number')) {
    throw new TypeError('differentiateHessian: x must be an array of numbers');
  }
  const n = x.length;
  const df: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const error: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let allSuccess = true;
  let totalNfev = 0;

  // Use a slightly smaller step for nested mixed partials when caller didn't override initialStep.
  const innerOpts: DifferentiateOptions = {
    ...opts,
    initialStep: opts.initialStep ?? 0.25,
    order: opts.order ?? 4,
  };

  for (let i = 0; i < n; i++) {
    // Diagonal second derivative directly with n = 2
    const diagRes = differentiate(
      (xi) => {
        const pt = x.slice();
        pt[i] = xi;
        return f(pt);
      },
      x[i],
      { ...innerOpts, n: 2 }
    );
    df[i][i] = diagRes.df;
    error[i][i] = diagRes.error;
    if (!diagRes.success) allSuccess = false;
    totalNfev += diagRes.nfev;

    // Off-diagonal mixed partial: ∂/∂x_i (∂f/∂x_j)
    for (let j = i + 1; j < n; j++) {
      const mixedRes = differentiate(
        (xi) => {
          const pt = x.slice();
          pt[i] = xi;
          const inner = differentiate(
            (xj) => {
              const p2 = pt.slice();
              p2[j] = xj;
              return f(p2);
            },
            x[j],
            innerOpts
          );
          totalNfev += inner.nfev;
          return inner.df;
        },
        x[i],
        innerOpts
      );
      df[i][j] = mixedRes.df;
      df[j][i] = mixedRes.df;
      error[i][j] = mixedRes.error;
      error[j][i] = mixedRes.error;
      if (!mixedRes.success) allSuccess = false;
      totalNfev += mixedRes.nfev;
    }
  }
  return { df, error, success: allSuccess, nfev: totalNfev };
}
