import { Unit, type UnitInstance } from '@danielsimonjr/mathts-core';
import { DimensionError, NumericError, secantNumeric } from '@danielsimonjr/mathts-core/internal';
import {
  convertToUnitScale,
  createUnitCallbackAdapter,
  derivedUnitScale,
  isUnitValue,
  normalizeLimits,
  normalizeScalarUnit,
  unitToFiniteNumber,
  wrapUnit,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';
/**
 * Open (non-bracketing) scalar root-finders.
 *
 * Complements the bracketing `findRoot` (bisection/Brent, `../../typed/numeric/root-finding.ts`)
 * with classic open methods that iterate from a starting point (or two)
 * without requiring a sign-change bracket: Newton–Raphson, secant, and
 * Halley's method (cubic convergence). All three support plain numbers and
 * physical Units.
 *
 * @packageDocumentation
 */

type f64 = number;
type i32 = number;

/** Central-difference step size: h = max(1, |x|) * cbrt(machine epsilon). */
const EPS_CBRT = Math.cbrt(2.220446049250313e-16);

function centralDiff1(f: (x: f64) => f64, x: f64): f64 {
  const h = Math.max(1, Math.abs(x)) * EPS_CBRT;
  return (f(x + h) - f(x - h)) / (2 * h);
}

function centralDiff2(f: (x: f64) => f64, x: f64): f64 {
  const h = Math.max(1, Math.abs(x)) * EPS_CBRT;
  return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
}

function resolveOpenTolerances(
  name: string,
  opts: { tol?: f64 | UnitInstance; xtol?: f64 | UnitInstance } | undefined,
  xUnit: UnitInstance | null,
  yUnit: UnitInstance | null
): { tol: f64; xtol: f64 } {
  let tol: f64;
  if (isUnitValue(opts?.tol)) {
    if (yUnit === null) {
      throw new DimensionError(
        `${name}: tol has a Unit (${opts.tol.formatUnits()}) but function returns plain numbers`
      );
    }
    tol = unitToFiniteNumber(name, opts.tol, yUnit, 'tol');
  } else {
    tol = opts?.tol ?? 1e-12;
  }

  let xtol: f64;
  if (isUnitValue(opts?.xtol)) {
    if (xUnit === null) {
      throw new DimensionError(
        `${name}: xtol has a Unit (${opts.xtol.formatUnits()}) but initial guess is a plain number`
      );
    }
    xtol = unitToFiniteNumber(name, opts.xtol, xUnit, 'xtol');
  } else if (opts?.xtol !== undefined) {
    xtol = opts.xtol;
  } else {
    xtol = isUnitValue(opts?.tol) ? 0 : tol;
  }

  return { tol, xtol };
}

/**
 * Shared open-method iteration: evaluate f, test |f| and step size, apply `step`.
 *
 * @param f - Function whose root is sought
 * @param x0 - Initial guess
 * @param fx0 - Pre-evaluated `f(x0)`
 * @param tol - Absolute residual tolerance
 * @param xtol - Absolute step tolerance
 * @param maxIter - Maximum iterations
 * @param name - Method name for non-convergence errors (`newton`, `halley`, …)
 * @param step - Returns the Newton/Halley step increment (already f/f′ or Halley form)
 */
function iterateRoot(
  f: (x: f64) => f64,
  x0: f64,
  fx0: f64,
  tol: f64,
  xtol: f64,
  maxIter: i32,
  name: string,
  step: (x: f64, fx: f64) => f64
): f64 {
  let x = x0;
  let fx = fx0;

  for (let iter = 0; iter < maxIter; iter++) {
    if (iter > 0) fx = f(x);
    if (Math.abs(fx) < tol) return x;

    const dx = step(x, fx);
    const xNext = x - dx;
    if (Math.abs(dx) < xtol || (xtol === 0 && dx === 0)) return xNext;
    x = xNext;
  }

  throw new NumericError({
    reason: 'convergence',
    message: `${name}: failed to converge within ${maxIter} iterations`,
  });
}

/**
 * Options for Newton's method.
 */
export interface NewtonOptions<X extends NumericOrUnit = f64> {
  /** Analytic derivative f'(x). If omitted, a central-difference estimate is used. */
  fprime?: (x: X) => NumericOrUnit;
  /** Absolute residual tolerance for convergence (default 1e-12). */
  tol?: f64 | UnitInstance;
  /** Absolute step tolerance for convergence (default: `tol` when numeric, `0` when `tol` is a Unit). */
  xtol?: f64 | UnitInstance;
  /** Maximum iterations (default 100) */
  maxIter?: i32;
}

/**
 * Find a root of f(x) = 0 via Newton–Raphson iteration:
 * `x_{k+1} = x_k - f(x_k) / f'(x_k)`.
 *
 * If `opts.fprime` is not supplied, the derivative is estimated by a
 * central difference with step `h = max(1, |x|) * cbrt(eps)`. Accepts plain
 * numbers or physical Units.
 *
 * @param f - Function whose root is sought
 * @param x0 - Initial guess
 * @param opts - Options (fprime, tol, xtol, maxIter)
 * @returns Approximate root
 *
 * @example
 * newton(x => x ** 2 - 2, 1) // => ~1.4142135623730951
 */
export function newton(f: (x: f64) => f64, x0: f64, opts?: NewtonOptions<f64>): f64;
export function newton(
  f: (x: UnitInstance) => NumericOrUnit,
  x0: UnitInstance,
  opts?: NewtonOptions<UnitInstance>
): UnitInstance;
export function newton(f: (x: f64) => UnitInstance, x0: f64, opts?: NewtonOptions<f64>): f64;
export function newton(
  f: (x: NumericOrUnit) => NumericOrUnit,
  x0: NumericOrUnit,
  opts?: NewtonOptions<NumericOrUnit>
): NumericOrUnit;
export function newton(
  f: (x: never) => unknown,
  x0: NumericOrUnit,
  opts?: NewtonOptions<never>
): NumericOrUnit {
  const { value: x0Num, unit: xUnit } = normalizeScalarUnit('newton', x0, 'x0');
  if (!Number.isFinite(x0Num)) {
    throw new RangeError('newton: x0 must be finite');
  }
  const adapter = createUnitCallbackAdapter('newton', f, xUnit, 'function');
  const fx0 = adapter.call(x0Num);
  const yUnit = adapter.getYUnit() ?? null;
  const { tol, xtol } = resolveOpenTolerances('newton', opts, xUnit, yUnit);
  const maxIter = opts?.maxIter ?? 100;

  const rawFprime = opts?.fprime;
  const derivScale = rawFprime ? derivedUnitScale(yUnit, xUnit, 1, 1) : 1;
  const evalFprime = rawFprime
    ? (x: f64): f64 => {
        const arg = xUnit !== null ? new Unit(x, xUnit) : x;
        const raw = rawFprime(arg as never);
        return convertToUnitScale('newton', raw, derivScale, 'fprime', false);
      }
    : undefined;

  const root = iterateRoot(adapter.call, x0Num, fx0, tol, xtol, maxIter, 'newton', (x, fx) => {
    const dfx = evalFprime ? evalFprime(x) : centralDiff1(adapter.call, x);
    if (Math.abs(dfx) < 1e-300) {
      throw new Error('newton: derivative near zero — cannot continue');
    }
    return fx / dfx;
  });
  return wrapUnit(root, xUnit);
}

/**
 * Options for the secant method.
 */
export interface SecantOptions {
  /** Absolute residual tolerance for convergence (default 1e-12). */
  tol?: f64 | UnitInstance;
  /** Absolute step tolerance for convergence (default: `tol` when numeric, `0` when `tol` is a Unit). */
  xtol?: f64 | UnitInstance;
  /** Maximum iterations (default 100) */
  maxIter?: i32;
}

/**
 * Find a root of f(x) = 0 via the secant method:
 * `x_{k+1} = x_k - f(x_k) (x_k - x_{k-1}) / (f(x_k) - f(x_{k-1}))`.
 *
 * Requires no derivative, but two initial estimates. Accepts plain numbers
 * or physical Units.
 *
 * @param f - Function whose root is sought
 * @param x0 - First initial estimate
 * @param x1 - Second initial estimate
 * @param opts - Options (tol, xtol, maxIter)
 * @returns Approximate root
 *
 * @example
 * secant(x => x ** 2 - 2, 1, 2) // => ~1.4142135623730951
 */
export function secant(f: (x: f64) => f64, x0: f64, x1: f64, opts?: SecantOptions): f64;
export function secant(
  f: (x: UnitInstance) => NumericOrUnit,
  x0: UnitInstance,
  x1: UnitInstance,
  opts?: SecantOptions
): UnitInstance;
export function secant(f: (x: f64) => UnitInstance, x0: f64, x1: f64, opts?: SecantOptions): f64;
export function secant(
  f: (x: NumericOrUnit) => NumericOrUnit,
  x0: NumericOrUnit,
  x1: NumericOrUnit,
  opts?: SecantOptions
): NumericOrUnit;
export function secant(
  f: (x: never) => unknown,
  x0: NumericOrUnit,
  x1: NumericOrUnit,
  opts?: SecantOptions
): NumericOrUnit {
  const { aNum, bNum, xUnit } = normalizeLimits('secant', x0, x1);
  if (!Number.isFinite(aNum) || !Number.isFinite(bNum)) {
    throw new RangeError('secant: initial estimates must be finite');
  }
  const adapter = createUnitCallbackAdapter('secant', f, xUnit, 'function');
  if (!isUnitValue(opts?.tol) && !isUnitValue(opts?.xtol) && opts?.xtol === undefined) {
    const root = secantNumeric(adapter.call, aNum, bNum, {
      tol: opts?.tol,
      maxIter: opts?.maxIter,
    });
    return wrapUnit(root, xUnit);
  }

  let xPrev = aNum;
  let x = bNum;
  let fPrev = adapter.call(xPrev);
  const yUnit = adapter.getYUnit() ?? null;
  const { tol, xtol } = resolveOpenTolerances('secant', opts, xUnit, yUnit);
  const maxIter = opts?.maxIter ?? 100;

  for (let iter = 0; iter < maxIter; iter++) {
    const fx = adapter.call(x);
    if (Math.abs(fx) < tol) return wrapUnit(x, xUnit);

    const denom = fx - fPrev;
    if (Math.abs(denom) < 1e-300) {
      throw new Error('secant: f(x_k) - f(x_{k-1}) near zero — cannot continue');
    }

    const dx = (fx * (x - xPrev)) / denom;
    const xNext = x - dx;
    if (Math.abs(dx) < xtol || (xtol === 0 && dx === 0)) return wrapUnit(xNext, xUnit);

    xPrev = x;
    fPrev = fx;
    x = xNext;
  }

  throw new NumericError({
    reason: 'convergence',
    fn: 'secant',
    message: `secant: failed to converge within ${maxIter} iterations`,
  });
}

/**
 * Options for Halley's method.
 */
export interface HalleyOptions<X extends NumericOrUnit = f64> {
  /** Analytic first derivative f'(x). If omitted, estimated via central difference. */
  fprime?: (x: X) => NumericOrUnit;
  /** Analytic second derivative f''(x). If omitted, estimated via central difference. */
  fprime2?: (x: X) => NumericOrUnit;
  /** Absolute residual tolerance for convergence (default 1e-12). */
  tol?: f64 | UnitInstance;
  /** Absolute step tolerance for convergence (default: `tol` when numeric, `0` when `tol` is a Unit). */
  xtol?: f64 | UnitInstance;
  /** Maximum iterations (default 100) */
  maxIter?: i32;
}

/**
 * Find a root of f(x) = 0 via Halley's method (cubic convergence):
 * `x_{k+1} = x_k - 2 f f' / (2 f'^2 - f f'')`.
 *
 * If `opts.fprime` / `opts.fprime2` are not supplied, both derivatives are
 * estimated by central differences with step `h = max(1, |x|) * cbrt(eps)`.
 * Accepts plain numbers or physical Units.
 *
 * @param f - Function whose root is sought
 * @param x0 - Initial guess
 * @param opts - Options (fprime, fprime2, tol, xtol, maxIter)
 * @returns Approximate root
 *
 * @example
 * halley(x => x ** 3 - 2, 1) // => ~1.2599210498948732
 */
export function halley(f: (x: f64) => f64, x0: f64, opts?: HalleyOptions<f64>): f64;
export function halley(
  f: (x: UnitInstance) => NumericOrUnit,
  x0: UnitInstance,
  opts?: HalleyOptions<UnitInstance>
): UnitInstance;
export function halley(f: (x: f64) => UnitInstance, x0: f64, opts?: HalleyOptions<f64>): f64;
export function halley(
  f: (x: NumericOrUnit) => NumericOrUnit,
  x0: NumericOrUnit,
  opts?: HalleyOptions<NumericOrUnit>
): NumericOrUnit;
export function halley(
  f: (x: never) => unknown,
  x0: NumericOrUnit,
  opts?: HalleyOptions<never>
): NumericOrUnit {
  const { value: x0Num, unit: xUnit } = normalizeScalarUnit('halley', x0, 'x0');
  if (!Number.isFinite(x0Num)) {
    throw new RangeError('halley: x0 must be finite');
  }
  const adapter = createUnitCallbackAdapter('halley', f, xUnit, 'function');
  const fx0 = adapter.call(x0Num);
  const yUnit = adapter.getYUnit() ?? null;
  const { tol, xtol } = resolveOpenTolerances('halley', opts, xUnit, yUnit);
  const maxIter = opts?.maxIter ?? 100;

  const rawFprime = opts?.fprime;
  const derivScale1 = rawFprime ? derivedUnitScale(yUnit, xUnit, 1, 1) : 1;
  const evalFprime = rawFprime
    ? (x: f64): f64 => {
        const arg = xUnit !== null ? new Unit(x, xUnit) : x;
        const raw = rawFprime(arg as never);
        return convertToUnitScale('halley', raw, derivScale1, 'fprime', false);
      }
    : undefined;

  const rawFprime2 = opts?.fprime2;
  const derivScale2 = rawFprime2 ? derivedUnitScale(yUnit, xUnit, 2, 1) : 1;
  const evalFprime2 = rawFprime2
    ? (x: f64): f64 => {
        const arg = xUnit !== null ? new Unit(x, xUnit) : x;
        const raw = rawFprime2(arg as never);
        return convertToUnitScale('halley', raw, derivScale2, 'fprime2', false);
      }
    : undefined;

  const root = iterateRoot(adapter.call, x0Num, fx0, tol, xtol, maxIter, 'halley', (x, fx) => {
    const dfx = evalFprime ? evalFprime(x) : centralDiff1(adapter.call, x);
    const d2fx = evalFprime2 ? evalFprime2(x) : centralDiff2(adapter.call, x);

    const denom = 2 * dfx * dfx - fx * d2fx;
    if (Math.abs(denom) < 1e-300) {
      throw new Error('halley: denominator near zero — cannot continue');
    }

    return (2 * fx * dfx) / denom;
  });
  return wrapUnit(root, xUnit);
}
