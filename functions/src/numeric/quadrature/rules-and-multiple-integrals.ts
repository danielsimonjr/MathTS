/**
 * Additional quadrature rules and multiple integrals.
 *
 * - {@link tanhSinh}: double-exponential (tanh-sinh) quadrature. Handles endpoint
 *   singularities and infinite intervals well. Abscissae are computed from the distance to
 *   the nearer endpoint, so the nodes stay strictly inside `(a, b)`.
 * - {@link clenshawCurtis}: Clenshaw-Curtis rule on Chebyshev extreme points.
 * - {@link dblquad} / {@link tplquad} / {@link nquad}: SciPy-order iterated adaptive
 *   integration (`f(y, x)`, `f(z, y, x)`, `f(x0, ..., x_{d-1})`) built on {@link quad}.
 * - {@link integral2} / {@link integral3} / {@link quad2d}: MATLAB-order iterated adaptive
 *   integration (`f(x, y)` and `f(x, y, z)`) with constant or callable bounds and infinite limits.
 *
 * @packageDocumentation
 */
import type { UnitInstance } from '@danielsimonjr/mathts-core';
import {
  attachIntegralUnit,
  createUnitCallbackAdapter,
  normalizeLimits,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  quad,
  checkFiniteLimits,
  type AdaptiveQuadOptions as QuadOptions,
  type AdaptiveQuadResult as QuadResult,
  type UnitQuadResult,
} from './adaptive-quad.js';
import { makeIntervalTransform } from './kronrod-rules.js';

/** Options for {@link tanhSinh}. */
export interface TanhSinhOptions {
  /** Relative tolerance between successive levels (default `1e-12`). */
  tol?: number;
  /** Maximum refinement level; level k uses step `2^{-k}` (default `10`). */
  maxLevel?: number;
}

/** A limit that is either a constant or a function of the outer variable `x`. */
export type Limit1 = number | ((x: number) => number);
/** A limit that is either a constant or a function of two outer variables `(x, y)`. */
export type Limit2 = number | ((x: number, y: number) => number);

/** One dimension's bounds for {@link nquad}: either `[lo, hi]` or a function of the outer variables. */
export type NQuadRange =
  readonly [number, number] | ((...outerVars: number[]) => readonly [number, number]);

/** Per-level or global options for {@link nquad}. */
export type NQuadOptionsInput =
  QuadOptions | readonly (QuadOptions | ((...outerVars: number[]) => QuadOptions) | undefined)[];

/** Options for MATLAB-style {@link integral2}, {@link integral3}, and {@link quad2d}. */
export interface MultiIntegralOptions {
  /** Relative error tolerance (alias for `tol`). */
  relTol?: number;
  /** Absolute error tolerance (alias for `atol`). */
  absTol?: number;
  /** Relative tolerance passed to {@link quad}. */
  tol?: number;
  /** Absolute tolerance passed to {@link quad}. */
  atol?: number;
  /** Maximum bisection depth passed to {@link quad}. */
  maxDepth?: number;
  /** Maximum panels passed to {@link quad}. */
  maxPanels?: number;
}

const TANH_SINH_T_MAX = 6;

/** Core finite-interval tanh-sinh quadrature on `[a, b]` with `a <= b`. */
function tanhSinhFinite(
  f: (x: number) => number,
  a: number,
  b: number,
  tol: number,
  maxLevel: number
): QuadResult {
  if (a === b) return { value: 0, error: 0, converged: true };
  const half = 0.5 * (b - a);

  let kept = 0;
  let dropped = 0;
  const levelSum = (h: number): number => {
    kept = 0;
    dropped = 0;
    const N = Math.floor(TANH_SINH_T_MAX / h);
    let s = 0;
    for (let j = -N; j <= N; j++) {
      const t = j * h;
      const u = (Math.PI / 2) * Math.sinh(t);
      const cu = Math.cosh(u);
      const w = (half * ((Math.PI / 2) * Math.cosh(t))) / (cu * cu);
      if (!(w > 0) || !Number.isFinite(w)) continue;
      // Distance to the nearer endpoint, computed without cancellation.
      const e = 2 / (Math.exp(2 * Math.abs(u)) + 1);
      const d = half * e;
      const x = u >= 0 ? b - d : a + d;
      // Never evaluate at an endpoint: nodes that round onto one are skipped.
      if (!(x > a && x < b)) continue;
      const fx = f(x);
      if (Number.isFinite(fx)) {
        s += w * fx;
        kept++;
      } else dropped++;
    }
    return h * s;
  };

  let prev = levelSum(1);
  let value = prev;
  let error = Number.POSITIVE_INFINITY;
  let converged = false;
  for (let level = 1; level <= maxLevel; level++) {
    const h = Math.pow(2, -level);
    value = levelSum(h);
    error = Math.abs(value - prev);
    if (error <= tol * Math.max(1, Math.abs(value))) {
      converged = !(kept === 0 && dropped > 0);
      break;
    }
    prev = value;
  }
  return { value, error, converged };
}

function tanhSinhNumeric(
  f: (x: number) => number,
  a: number,
  b: number,
  opts: TanhSinhOptions = {}
): QuadResult {
  const transform = makeIntervalTransform('tanhSinh', a, b);
  const tol = opts.tol ?? 1e-12;
  const maxLevel = opts.maxLevel ?? 10;

  if (!transform.isInfinite) {
    if (a > b) {
      const r = tanhSinhFinite(f, b, a, tol, maxLevel);
      return { ...r, value: -r.value };
    }
    return tanhSinhFinite(f, a, b, tol, maxLevel);
  }

  let sawNonFinite = false;
  const mapped = (u: number): number => {
    const val = f(transform.toX(u)) * transform.jacobian(u);
    if (!Number.isFinite(val)) sawNonFinite = true;
    return val;
  };
  const r = tanhSinhFinite(mapped, transform.uMin, transform.uMax, tol, maxLevel);
  if (
    !Number.isFinite(r.value) ||
    !Number.isFinite(r.error) ||
    (sawNonFinite && !r.converged) ||
    (!r.converged && r.error > 1e-3 * Math.max(1, Math.abs(r.value)))
  ) {
    throw new RangeError('tanhSinh: the improper integral did not converge to a finite value');
  }
  return r;
}

/**
 * Tanh-sinh (double-exponential) quadrature of `f` over `[a, b]` (finite or infinite bounds).
 *
 * On finite intervals, uses the substitution `x = m + h·tanh(π/2 · sinh t)` (`m` midpoint,
 * `h` half-width) with the trapezoid rule in `t` at step `2^{-k}`. Infinite limits are first
 * mapped onto a finite open interval before applying tanh-sinh. Accepts plain numbers or
 * physical Units.
 *
 * @param f - Scalar integrand
 * @param a - Lower integration limit (finite, `±Infinity`, or Unit)
 * @param b - Upper integration limit (finite, `±Infinity`, or Unit)
 * @param opts - Optional `{ tol, maxLevel }`
 * @returns `{ value, error, converged }`
 * @throws TypeError when `f` is not a function or limits are not numbers/compatible Units
 * @throws RangeError when a limit is NaN, both limits are equal infinities, or an improper
 *   integral produces a non-finite result
 *
 * @example
 * tanhSinh((x) => 1 / Math.sqrt(1 - x * x), -1, 1).value // ~pi
 * tanhSinh((x) => Math.exp(-x), 0, Infinity).value       // ~1
 */
export function tanhSinh(
  f: (x: number) => number,
  a: number,
  b: number,
  opts?: TanhSinhOptions
): QuadResult;
export function tanhSinh(
  f: (x: UnitInstance) => UnitInstance,
  a: UnitInstance,
  b: UnitInstance,
  opts?: TanhSinhOptions
): UnitQuadResult;
export function tanhSinh(
  f: (x: UnitInstance) => number,
  a: UnitInstance,
  b: UnitInstance,
  opts?: TanhSinhOptions
): UnitQuadResult;
export function tanhSinh(
  f: (x: number) => UnitInstance,
  a: number,
  b: number,
  opts?: TanhSinhOptions
): UnitQuadResult;
export function tanhSinh(
  f: (x: NumericOrUnit) => NumericOrUnit,
  a: NumericOrUnit,
  b: NumericOrUnit,
  opts?: TanhSinhOptions
): QuadResult | UnitQuadResult;
export function tanhSinh(
  f: (x: never) => unknown,
  a: NumericOrUnit,
  b: NumericOrUnit,
  opts: TanhSinhOptions = {}
): QuadResult | UnitQuadResult {
  if (typeof f !== 'function') {
    throw new TypeError('tanhSinh: integrand f must be a function');
  }
  const { aNum, bNum, xUnit } = normalizeLimits('tanhSinh', a, b);
  const adapter = createUnitCallbackAdapter('tanhSinh', f, xUnit, 'integrand');
  const r = tanhSinhNumeric(adapter.call, aNum, bNum, opts);
  if (adapter.getYUnit() === undefined && xUnit !== null && Number.isFinite(aNum)) {
    adapter.call(aNum);
  }
  const yUnit = adapter.getYUnit() ?? null;
  if (xUnit === null && yUnit === null) return r;
  return {
    value: attachIntegralUnit(r.value, yUnit, xUnit),
    error: attachIntegralUnit(r.error, yUnit, xUnit),
    converged: r.converged,
  };
}

/**
 * Clenshaw-Curtis quadrature of `f` over `[a, b]` with `n` intervals on the
 * is rounded up to the next even value.
 *
 * @param f - Scalar integrand
 * @param a - Finite lower limit
 * @param b - Finite upper limit
 * @param n - Number of Chebyshev intervals (integer >= 2)
 * @returns Approximate definite integral
 * @throws TypeError when `f` is not a function
 * @throws RangeError when limits are not finite or `n < 2`
 *
 * @example
 * clenshawCurtis((x) => x ** 4, -1, 1, 8) // 0.4
 */
export function clenshawCurtis(f: (x: number) => number, a: number, b: number, n: number): number {
  if (typeof f !== 'function') {
    throw new TypeError('clenshawCurtis: integrand f must be a function');
  }
  checkFiniteLimits(a, b, 'clenshawCurtis');
  if (!Number.isInteger(n) || n < 2) {
    throw new RangeError('clenshawCurtis: n must be an integer ≥ 2');
  }
  const N = n % 2 === 0 ? n : n + 1;
  const half = 0.5 * (b - a);
  const mid = 0.5 * (a + b);
  let s = 0;
  for (let k = 0; k <= N; k++) {
    const theta = (k * Math.PI) / N;
    let acc = 1;
    for (let j = 1; j <= N / 2; j++) {
      const bj = j === N / 2 ? 1 : 2;
      acc -= (bj / (4 * j * j - 1)) * Math.cos(2 * j * theta);
    }
    const ck = k === 0 || k === N ? 1 : 2;
    const wk = (ck / N) * acc;
    s += wk * f(mid + half * Math.cos(theta));
  }
  return half * s;
}

function asLimit1(v: Limit1, x: number): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'function') return v(x);
  throw new TypeError('integration limit must be a number or a function');
}

function asLimit2(v: Limit2, x: number, y: number): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'function') return v(x, y);
  throw new TypeError('integration limit must be a number or a function');
}

function toQuadOpts(opts?: MultiIntegralOptions): QuadOptions | undefined {
  if (opts === undefined) return undefined;
  const out: QuadOptions = {};
  const tol = opts.tol ?? opts.relTol;
  const atol = opts.atol ?? opts.absTol;
  if (tol !== undefined) out.tol = tol;
  if (atol !== undefined) out.atol = atol;
  if (opts.maxDepth !== undefined) out.maxDepth = opts.maxDepth;
  if (opts.maxPanels !== undefined) out.maxPanels = opts.maxPanels;
  return out;
}

/**
 * Iterated integral `∫_{ax}^{bx} ∫_{gy(x)}^{hy(x)} f(y, x) dy dx`, with both
 * levels integrated by {@link quad}. Argument order matches SciPy (`f(y, x)`).
 * Supports both finite and infinite limits.
 *
 * @param f - Integrand `f(y, x)`
 * @param ax - Outer lower limit for `x`
 * @param bx - Outer upper limit for `x`
 * @param gy - Inner lower limit for `y` (constant or `(x) => number`)
 * @param hy - Inner upper limit for `y` (constant or `(x) => number`)
 * @param opts - Optional {@link QuadOptions} passed to each level
 * @returns `{ value, error, converged }`
 *
 * @example
 * dblquad((y, x) => x * y, 0, 1, 0, 1).value // 0.25
 */
export function dblquad(
  f: (y: number, x: number) => number,
  ax: number,
  bx: number,
  gy: Limit1,
  hy: Limit1,
  opts?: QuadOptions
): QuadResult {
  if (typeof f !== 'function') {
    throw new TypeError('dblquad: integrand f must be a function');
  }
  let innerConverged = true;
  const inner = (x: number): number => {
    const lo = asLimit1(gy, x);
    const hi = asLimit1(hy, x);
    const r = quad((y) => f(y, x), lo, hi, opts);
    if (!r.converged) innerConverged = false;
    return r.value;
  };
  const outer = quad(inner, ax, bx, opts);
  return { value: outer.value, error: outer.error, converged: outer.converged && innerConverged };
}

/**
 * Triple iterated integral `∫_{ax}^{bx} ∫_{gy(x)}^{hy(x)} ∫_{qz(x,y)}^{rz(x,y)}
 * f(z, y, x) dz dy dx`, each level integrated by {@link quad}. Argument order matches
 * SciPy (`f(z, y, x)`). Supports both finite and infinite limits.
 *
 * @param f - Integrand `f(z, y, x)`
 * @param ax - Outer lower limit for `x`
 * @param bx - Outer upper limit for `x`
 * @param gy - Middle lower limit for `y`
 * @param hy - Middle upper limit for `y`
 * @param qz - Inner lower limit for `z`
 * @param rz - Inner upper limit for `z`
 * @param opts - Optional {@link QuadOptions} passed to each level
 * @returns `{ value, error, converged }`
 *
 * @example
 * tplquad((z, y, x) => x * y * z, 0, 1, 0, 1, 0, 1).value // 0.125
 */
export function tplquad(
  f: (z: number, y: number, x: number) => number,
  ax: number,
  bx: number,
  gy: Limit1,
  hy: Limit1,
  qz: Limit2,
  rz: Limit2,
  opts?: QuadOptions
): QuadResult {
  if (typeof f !== 'function') {
    throw new TypeError('tplquad: integrand f must be a function');
  }
  let innerConverged = true;
  const inner = (x: number): number => {
    const lo = asLimit1(gy, x);
    const hi = asLimit1(hy, x);
    const mid = quad(
      (y) => {
        const zLo = asLimit2(qz, x, y);
        const zHi = asLimit2(rz, x, y);
        const r = quad((z) => f(z, y, x), zLo, zHi, opts);
        if (!r.converged) innerConverged = false;
        return r.value;
      },
      lo,
      hi,
      opts
    );
    if (!mid.converged) innerConverged = false;
    return mid.value;
  };
  const outer = quad(inner, ax, bx, opts);
  return { value: outer.value, error: outer.error, converged: outer.converged && innerConverged };
}

/**
 * MATLAB-order double integral `∫_{xmin}^{xmax} ∫_{ymin(x)}^{ymax(x)} f(x, y) dy dx`.
 *
 * Unlike {@link dblquad} (SciPy `f(y, x)` order), `integral2` passes `(x, y)` in MATLAB order.
 * Supports constant or function-valued `ymin`/`ymax` and infinite bounds.
 *
 * @param f - Integrand `f(x, y)`
 * @param xmin - Lower bound for `x` (finite or `±Infinity`)
 * @param xmax - Upper bound for `x` (finite or `±Infinity`)
 * @param ymin - Lower bound for `y` (number or `(x) => number`)
 * @param ymax - Upper bound for `y` (number or `(x) => number`)
 * @param opts - Optional tolerances and panel limits
 * @returns `{ value, error, converged }`
 *
 * @example
 * integral2((x, y) => x * y, 0, 1, 0, (x) => x).value // => 0.125
 */
export function integral2(
  f: (x: number, y: number) => number,
  xmin: number,
  xmax: number,
  ymin: Limit1,
  ymax: Limit1,
  opts?: MultiIntegralOptions
): QuadResult {
  if (typeof f !== 'function') {
    throw new TypeError('integral2: integrand f must be a function');
  }
  return dblquad((y, x) => f(x, y), xmin, xmax, ymin, ymax, toQuadOpts(opts));
}

/**
 * MATLAB-compatible planar double integral `quad2d(f, a, b, c, d, opts?)` in `f(x, y)` order.
 *
 * Equivalent to {@link integral2} with `c` and `d` as constant or `(x) => number` bounds.
 *
 * @param f - Integrand `f(x, y)`
 * @param a - Lower bound for `x`
 * @param b - Upper bound for `x`
 * @param c - Lower bound for `y` (number or `(x) => number`)
 * @param d - Upper bound for `y` (number or `(x) => number`)
 * @param opts - Optional tolerances and panel limits
 * @returns `{ value, error, converged }`
 *
 * @example
 * quad2d((x, y) => x + y, 0, 1, 0, 1).value // => 1
 */
export function quad2d(
  f: (x: number, y: number) => number,
  a: number,
  b: number,
  c: Limit1,
  d: Limit1,
  opts?: MultiIntegralOptions
): QuadResult {
  if (typeof f !== 'function') {
    throw new TypeError('quad2d: integrand f must be a function');
  }
  return dblquad((y, x) => f(x, y), a, b, c, d, toQuadOpts(opts));
}

/**
 * MATLAB-order triple integral
 * `∫_{xmin}^{xmax} ∫_{ymin(x)}^{ymax(x)} ∫_{zmin(x,y)}^{zmax(x,y)} f(x, y, z) dz dy dx`.
 *
 * Unlike {@link tplquad} (SciPy `f(z, y, x)` order), `integral3` passes `(x, y, z)` in MATLAB order.
 *
 * @param f - Integrand `f(x, y, z)`
 * @param xmin - Lower bound for `x`
 * @param xmax - Upper bound for `x`
 * @param ymin - Lower bound for `y` (number or `(x) => number`)
 * @param ymax - Upper bound for `y` (number or `(x) => number`)
 * @param zmin - Lower bound for `z` (number or `(x, y) => number`)
 * @param zmax - Upper bound for `z` (number or `(x, y) => number`)
 * @param opts - Optional tolerances and panel limits
 * @returns `{ value, error, converged }`
 *
 * @example
 * integral3((x, y, z) => x * y * z, 0, 1, 0, 1, 0, 1).value // => 0.125
 */
export function integral3(
  f: (x: number, y: number, z: number) => number,
  xmin: number,
  xmax: number,
  ymin: Limit1,
  ymax: Limit1,
  zmin: Limit2,
  zmax: Limit2,
  opts?: MultiIntegralOptions
): QuadResult {
  if (typeof f !== 'function') {
    throw new TypeError('integral3: integrand f must be a function');
  }
  return tplquad((z, y, x) => f(x, y, z), xmin, xmax, ymin, ymax, zmin, zmax, toQuadOpts(opts));
}

/**
 * General N-dimensional iterated adaptive integration mirroring `scipy.integrate.nquad`.
 *
 * `ranges[0]` is the innermost integration variable `x0` and `ranges[d - 1]` is the outermost
 * variable `x_{d-1}`, matching `f(x0, x1, ..., x_{d-1})`. Each entry of `ranges` is either a
 * constant pair `[lo, hi]` (finite or `±Infinity`) or a callable `(...outerVars) => [lo, hi]`
 * receiving the outer variables `(x_{k+1}, ..., x_{d-1})`.
 *
 * @param f - Integrand `f(x0, x1, ..., x_{d-1})`
 * @param ranges - Array of length `d >= 1` specifying integration bounds from innermost to outermost
 * @param opts - Shared {@link QuadOptions} or per-level array of options/factories
 * @returns `{ value, error, converged }`
 * @throws TypeError on non-function `f` or invalid `ranges`
 * @throws RangeError when `ranges` is empty or any range pair does not have length 2
 *
 * @example
 * // ∫_0^1 ∫_0^x (x * y) dy dx  (ranges[0] is y in [0, x], ranges[1] is x in [0, 1])
 * nquad((y, x) => x * y, [(x) => [0, x], [0, 1]]).value // => 0.125
 */
export function nquad(
  f: (...coords: number[]) => number,
  ranges: readonly NQuadRange[],
  opts?: NQuadOptionsInput
): QuadResult {
  if (typeof f !== 'function') {
    throw new TypeError('nquad: integrand f must be a function');
  }
  if (!Array.isArray(ranges)) {
    throw new TypeError('nquad: ranges must be an array of [lo, hi] pairs or bound functions');
  }
  const depth = ranges.length;
  if (depth === 0) {
    throw new RangeError('nquad: ranges must contain at least one dimension');
  }
  if (Array.isArray(opts) && opts.length !== depth) {
    throw new RangeError(
      `nquad: opts array length (${opts.length}) must match ranges length (${depth})`
    );
  }

  let allConverged = true;

  function resolveBounds(level: number, outerVars: number[]): readonly [number, number] {
    const entry = ranges[level];
    const bounds = typeof entry === 'function' ? entry(...outerVars) : entry;
    if (!Array.isArray(bounds) || bounds.length !== 2) {
      throw new RangeError(`nquad: range at dimension ${level} must be a [lo, hi] pair`);
    }
    return [bounds[0], bounds[1]];
  }

  const isOptsList = (
    v: NQuadOptionsInput
  ): v is readonly (QuadOptions | ((...outerVars: number[]) => QuadOptions) | undefined)[] =>
    Array.isArray(v);

  function resolveOpts(level: number, outerVars: number[]): QuadOptions | undefined {
    if (opts === undefined) return undefined;
    if (isOptsList(opts)) {
      const entry = opts[level];
      return typeof entry === 'function' ? entry(...outerVars) : entry;
    }
    return opts;
  }

  function integrateLevel(level: number, outerVars: number[]): QuadResult {
    const [lo, hi] = resolveBounds(level, outerVars);
    const levelOpts = resolveOpts(level, outerVars);
    if (level === 0) {
      const r = quad((x0) => f(x0, ...outerVars), lo, hi, levelOpts);
      if (!r.converged) allConverged = false;
      return r;
    }
    const r = quad(
      (xk) => {
        const inner = integrateLevel(level - 1, [xk, ...outerVars]);
        if (!inner.converged) allConverged = false;
        return inner.value;
      },
      lo,
      hi,
      levelOpts
    );
    if (!r.converged) allConverged = false;
    return r;
  }

  const top = integrateLevel(depth - 1, []);
  return {
    value: top.value,
    error: top.error,
    converged: top.converged && allConverged,
  };
}
