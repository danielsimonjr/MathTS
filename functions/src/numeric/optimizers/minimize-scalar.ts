/**
 * Scalar (1-D) function minimization via Brent's method.
 *
 * Distinct from root-finding (`findRoot`, `newton`, `secant`, `halley`, which
 * solve f(x) = 0): this locates a local minimizer of f over a bounded
 * interval. Combines golden-section search (guaranteed, slow) with parabolic
 * interpolation (fast near a smooth minimum) — the classic algorithm of
 * Brent (1973) / Numerical Recipes §10.2, and the same method behind
 * `scipy.optimize.minimize_scalar(method='bounded')`.
 *
 * @packageDocumentation
 */

import type { UnitInstance } from '@danielsimonjr/mathts-core';
import {
  createUnitCallbackAdapter,
  isUnitValue,
  normalizeLimits,
  wrapUnit,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';
import { bracket } from '../optimize/line-search.js';
import { golden, goldenBounded } from '../optimize/scalar-roots.js';
import { assertKnownOptions } from '../optimize/validation.js';

type f64 = number;
type i32 = number;

/** Golden ratio conjugate: (3 - sqrt(5)) / 2 ≈ 0.3819660. */
const GOLD = (3 - Math.sqrt(5)) / 2;

/** Machine epsilon (IEEE-754 double). */
const EPS = 2.220446049250313e-16;

const MINIMIZE_SCALAR_ALLOWED = new Set(['bracket', 'bounds', 'method', 'tol', 'maxIter']);

/**
 * Options for {@link minimizeScalar}.
 */
export interface MinimizeScalarOptions {
  /**
   * Interval `[a, b]` to search over (bounded Brent). Accepts numbers or
   * compatible `Unit` bounds. If omitted, defaults to `[-10, 10]` — a generic
   * finite bracket; supply an explicit bracket for functions whose minimum may
   * lie outside that range.
   */
  bracket?: [NumericOrUnit, NumericOrUnit];
  /** Alias for `bracket` (SciPy `minimize_scalar(bounds=...)`). */
  bounds?: [NumericOrUnit, NumericOrUnit];
  /** Method: `'bounded'` (default Brent on interval), `'brent'`, or `'golden'`. */
  method?: 'bounded' | 'brent' | 'golden';
  /** Convergence tolerance on the interval width (default 1e-8). */
  tol?: f64;
  /** Maximum iterations (default 100). */
  maxIter?: i32;
}

/**
 * Result of {@link minimizeScalar} for plain numeric inputs and objectives.
 */
export interface MinimizeScalarResult {
  /** The minimizer. */
  x: f64;
  /** f(x) at the minimizer. */
  fval: f64;
}

/**
 * Result of {@link minimizeScalar} when the search interval or objective carries physical Units.
 */
export interface UnitMinimizeScalarResult {
  /** The minimizer, carrying the bracket's physical Unit when supplied. */
  x: NumericOrUnit;
  /** `f(x)` at the minimizer, carrying the objective's physical Unit when returned. */
  fval: NumericOrUnit;
}

function minimizeScalarNumeric(
  f: (x: f64) => f64,
  a0: f64,
  b0: f64,
  tol: f64,
  maxIter: i32
): MinimizeScalarResult {
  let a = Math.min(a0, b0);
  let b = Math.max(a0, b0);

  // x: point with least function value so far; w: point with second-least;
  // v: previous value of w. e: step size two iterations back (0 disables
  // parabolic fit on the first pass); d: the most recent step taken.
  let x = a + GOLD * (b - a);
  let w = x;
  let v = x;
  let fx = f(x);
  let fw = fx;
  let fv = fx;
  let e = 0;
  let d = 0;

  for (let iter = 0; iter < maxIter; iter++) {
    const xm = 0.5 * (a + b);
    const tol1 = tol * Math.abs(x) + EPS;
    const tol2 = 2 * tol1;

    if (Math.abs(x - xm) <= tol2 - 0.5 * (b - a)) break;

    let useGolden = true;
    if (Math.abs(e) > tol1) {
      // Attempt parabolic interpolation through (x, fx), (w, fw), (v, fv).
      const r = (x - w) * (fx - fv);
      let q = (x - v) * (fx - fw);
      let p = (x - v) * q - (x - w) * r;
      q = 2 * (q - r);
      if (q > 0) p = -p;
      q = Math.abs(q);
      const eTemp = e;
      e = d;

      // Accept the parabolic step only if it stays within the bracket and
      // is smaller than half the pre-previous step (Brent's guard against
      // slow/non-convergent parabolic sequences).
      if (Math.abs(p) < Math.abs(0.5 * q * eTemp) && p > q * (a - x) && p < q * (b - x)) {
        d = p / q;
        const u = x + d;
        if (u - a < tol2 || b - u < tol2) {
          d = xm - x >= 0 ? tol1 : -tol1;
        }
        useGolden = false;
      }
    }

    if (useGolden) {
      e = x >= xm ? a - x : b - x;
      d = GOLD * e;
    }

    const u = Math.abs(d) >= tol1 ? x + d : x + (d >= 0 ? tol1 : -tol1);
    const fu = f(u);

    if (fu <= fx) {
      if (u >= x) a = x;
      else b = x;
      v = w;
      fv = fw;
      w = x;
      fw = fx;
      x = u;
      fx = fu;
    } else {
      if (u < x) a = u;
      else b = u;
      if (fu <= fw || w === x) {
        v = w;
        fv = fw;
        w = u;
        fw = fu;
      } else if (fu <= fv || v === x || v === w) {
        v = u;
        fv = fu;
      }
    }
  }

  return { x, fval: fx };
}

/**
 * Minimize a scalar function `f: R -> R` over a bounded interval using
 * Brent's method (golden-section search + parabolic interpolation).
 *
 * Accepts either `minimizeScalar(f, { bracket: [a, b], tol, maxIter })` or the
 * positional bracket form `minimizeScalar(f, a, b, opts?)`. Both plain numbers
 * and compatible physical Units are supported. If no bracket is supplied, the
 * default search interval is `[-10, 10]`.
 *
 * @param f - Function to minimize
 * @param optsOrA - Options object or positional lower bound
 * @param b - Positional upper bound (when `optsOrA` is a lower bound)
 * @param opts - Optional tolerances/iteration limit for positional form
 * @returns `{ x, fval }` — the minimizer and its function value
 *
 * @example
 * minimizeScalar(x => (x - 2) ** 2) // => { x: ~2, fval: ~0 }
 * minimizeScalar(Math.sin, { bracket: [0, 2 * Math.PI] }) // => { x: ~3pi/2, fval: ~-1 }
 */
export function minimizeScalar(
  f: (x: f64) => f64,
  opts?: {
    bracket?: [f64, f64];
    bounds?: [f64, f64];
    method?: 'bounded' | 'brent' | 'golden';
    tol?: f64;
    maxIter?: i32;
  }
): MinimizeScalarResult;
export function minimizeScalar(
  f: (x: f64) => f64,
  a: f64,
  b: f64,
  opts?: Omit<MinimizeScalarOptions, 'bracket'>
): MinimizeScalarResult;
export function minimizeScalar(
  f: (x: UnitInstance) => NumericOrUnit,
  opts: {
    bracket: [UnitInstance, UnitInstance];
    method?: 'bounded' | 'brent' | 'golden';
    tol?: f64;
    maxIter?: i32;
  }
): UnitMinimizeScalarResult;
export function minimizeScalar(
  f: (x: UnitInstance) => NumericOrUnit,
  a: UnitInstance,
  b: UnitInstance,
  opts?: Omit<MinimizeScalarOptions, 'bracket'>
): UnitMinimizeScalarResult;
export function minimizeScalar(
  f: (x: f64) => UnitInstance,
  opts?: {
    bracket?: [f64, f64];
    bounds?: [f64, f64];
    method?: 'bounded' | 'brent' | 'golden';
    tol?: f64;
    maxIter?: i32;
  }
): UnitMinimizeScalarResult;
export function minimizeScalar(
  f: (x: f64) => UnitInstance,
  a: f64,
  b: f64,
  opts?: Omit<MinimizeScalarOptions, 'bracket'>
): UnitMinimizeScalarResult;
export function minimizeScalar(
  f: (x: NumericOrUnit) => NumericOrUnit,
  optsOrA?: MinimizeScalarOptions | NumericOrUnit,
  b?: NumericOrUnit,
  opts?: MinimizeScalarOptions
): MinimizeScalarResult | UnitMinimizeScalarResult;
export function minimizeScalar(
  f: (x: never) => unknown,
  optsOrA?: MinimizeScalarOptions | NumericOrUnit,
  b?: NumericOrUnit,
  opts?: MinimizeScalarOptions
): MinimizeScalarResult | UnitMinimizeScalarResult {
  let aRaw: unknown;
  let bRaw: unknown;
  let resolvedOpts: MinimizeScalarOptions | undefined;

  if (optsOrA === undefined) {
    aRaw = -10;
    bRaw = 10;
    resolvedOpts = undefined;
  } else if (typeof optsOrA === 'number' || isUnitValue(optsOrA)) {
    if (b === undefined) {
      throw new TypeError(
        'minimizeScalar: positional bracket requires both lower and upper bounds'
      );
    }
    aRaw = optsOrA;
    bRaw = b;
    resolvedOpts = opts;
  } else if (typeof optsOrA === 'object' && optsOrA !== null && !Array.isArray(optsOrA)) {
    resolvedOpts = optsOrA;
    assertKnownOptions('minimizeScalar', resolvedOpts, MINIMIZE_SCALAR_ALLOWED);
    const interval = resolvedOpts.bracket ?? resolvedOpts.bounds;
    if (interval !== undefined) {
      if (!Array.isArray(interval) || interval.length !== 2) {
        throw new RangeError('minimizeScalar: bracket must be a 2-element [a, b] pair');
      }
      [aRaw, bRaw] = interval;
    } else {
      aRaw = -10;
      bRaw = 10;
    }
  } else {
    throw new TypeError(
      'minimizeScalar: second argument must be an options object or a lower bound (number or Unit)'
    );
  }

  if (resolvedOpts) {
    assertKnownOptions('minimizeScalar', resolvedOpts, MINIMIZE_SCALAR_ALLOWED);
  }
  const method = resolvedOpts?.method ?? 'bounded';
  if (method !== 'bounded' && method !== 'brent' && method !== 'golden') {
    throw new TypeError(`minimizeScalar: unknown method "${String(method)}"`);
  }
  const hasExplicitInterval =
    typeof optsOrA === 'number' ||
    isUnitValue(optsOrA) ||
    resolvedOpts?.bracket !== undefined ||
    resolvedOpts?.bounds !== undefined;

  const { aNum, bNum, xUnit } = normalizeLimits('minimizeScalar', aRaw, bRaw);
  if (!Number.isFinite(aNum) || !Number.isFinite(bNum)) {
    throw new RangeError('minimizeScalar: bracket limits must be finite');
  }

  const tol = resolvedOpts?.tol ?? 1e-8;
  const maxIter = resolvedOpts?.maxIter ?? 100;
  const adapter = createUnitCallbackAdapter('minimizeScalar', f, xUnit, 'objective');
  let r: MinimizeScalarResult;
  if (method === 'golden') {
    if (hasExplicitInterval) {
      r = goldenBounded(adapter.call, aNum, bNum, tol, Math.max(maxIter, 500));
    } else {
      const res = golden(adapter.call, { tol, maxiter: Math.max(maxIter, 500), fullOutput: true });
      r = { x: res.x, fval: res.fval };
    }
  } else {
    let lo = aNum;
    let hi = bNum;
    if (method === 'brent' && !hasExplicitInterval) {
      const br = bracket(adapter.call, 0, 1);
      lo = br.xa;
      hi = br.xc;
    }
    r = minimizeScalarNumeric(adapter.call, lo, hi, tol, maxIter);
  }
  const yUnit = adapter.getYUnit() ?? null;
  if (xUnit === null && yUnit === null) return r;
  return {
    x: wrapUnit(r.x, xUnit),
    fval: wrapUnit(r.fval, yUnit),
  };
}
