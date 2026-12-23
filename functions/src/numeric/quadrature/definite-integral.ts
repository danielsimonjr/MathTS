/**
 * One entry point for the numeric integrals of a function over an interval, with the choice of
 * method that Mathcad gives.
 *
 * @packageDocumentation
 */

import type { NumericOrUnit } from '@danielsimonjr/mathts-matrix/internal';
import { gaussQuad, romberg, simpson } from '../../typed/integration.js';
import { quad } from './adaptive-quad.js';
import { tanhSinh } from './rules-and-multiple-integrals.js';

/**
 * How {@link definiteIntegral} integrates:
 *
 * - `adaptive` (default): adaptive Gauss-Kronrod quadrature, also for infinite limits;
 * - `tanhSinh`: double-exponential quadrature, for singular ends and infinite limits;
 * - `romberg`, `simpson`, `gauss`: Romberg, composite Simpson and Gauss-Legendre rules, for
 *   smooth functions on a finite interval.
 */
export type IntegralMethod = 'adaptive' | 'tanhSinh' | 'romberg' | 'simpson' | 'gauss';

/** Options of {@link definiteIntegral}. */
export interface DefiniteIntegralOptions {
  /** The method. Default `'adaptive'`. */
  method?: IntegralMethod;
  /** Tolerance of the adaptive methods, relative to the value. Default: that of the method. */
  tol?: number;
  /** Number of subintervals of `simpson` and `gauss`. Default 256. */
  intervals?: number;
}

const METHODS: ReadonlySet<string> = /* @__PURE__ */ new Set([
  'adaptive',
  'tanhSinh',
  'romberg',
  'simpson',
  'gauss',
]);

const isInfinite = (limit: NumericOrUnit): boolean =>
  typeof limit === 'number' && !Number.isFinite(limit);

/**
 * The integral of `f` from `a` to `b` by a method of choice.
 *
 * @param f - The integrand, called with a number, or with a quantity when the limits are ones
 * @param a - Lower limit: a number, `-Infinity` or a quantity
 * @param b - Upper limit: a number, `Infinity` or a quantity
 * @param options - `{ method, tol, intervals }`
 * @returns The integral, with the units of `f` times those of the limits
 * @throws RangeError for an unknown method, for a rule that needs finite limits, and for an
 *   integral that does not converge
 *
 * @example
 * ```ts
 * definiteIntegral((x) => Math.exp(-x * x), 0, Infinity); // 0.886226925452758
 * definiteIntegral(Math.sin, 0, Math.PI, { method: 'romberg' }); // 2
 * ```
 */
export function definiteIntegral(
  f: (x: number) => number,
  a: number,
  b: number,
  options?: DefiniteIntegralOptions
): number;
export function definiteIntegral(
  f: (x: never) => unknown,
  a: NumericOrUnit,
  b: NumericOrUnit,
  options?: DefiniteIntegralOptions
): NumericOrUnit;
export function definiteIntegral(
  f: (x: never) => unknown,
  a: NumericOrUnit,
  b: NumericOrUnit,
  options: DefiniteIntegralOptions = {}
): NumericOrUnit {
  const fn = 'definiteIntegral';
  if (typeof f !== 'function') throw new TypeError(`${fn}: f must be a function`);
  const { method = 'adaptive', tol, intervals = 256, ...unknown } = options;
  const [extra] = Object.keys(unknown);
  if (extra !== undefined) throw new TypeError(`${fn}: unknown option "${extra}"`);
  if (!METHODS.has(method)) {
    throw new RangeError(
      `${fn}: unknown method "${String(method)}"; use ${[...METHODS].join(', ')}`
    );
  }
  if (tol !== undefined && !(typeof tol === 'number' && tol > 0 && Number.isFinite(tol))) {
    throw new RangeError(`${fn}: tol must be a positive number`);
  }
  if (!Number.isInteger(intervals) || intervals < 2 || intervals % 2 !== 0) {
    throw new RangeError(`${fn}: intervals must be an even integer of at least 2`);
  }
  if (Number.isNaN(a) || Number.isNaN(b)) throw new RangeError(`${fn}: a limit is NaN`);
  const g = f as (x: NumericOrUnit) => NumericOrUnit;
  if (method === 'adaptive' || method === 'tanhSinh') {
    const tolerance = tol === undefined ? {} : { tol };
    const { value, converged } =
      method === 'adaptive' ? quad(g, a, b, tolerance) : tanhSinh(g, a, b, tolerance);
    if (!converged) {
      throw new RangeError(
        `${fn}: the integral did not converge; it may diverge, or need another method or tolerance`
      );
    }
    if (Array.isArray(value)) throw new TypeError(`${fn}: f must give a number or a quantity`);
    return value;
  }
  if (isInfinite(a) || isInfinite(b)) {
    throw new RangeError(
      `${fn}: the method "${method}" needs finite limits; use adaptive or tanhSinh`
    );
  }
  if (method === 'romberg') return romberg(g, a, b, tol);
  if (method === 'simpson') return simpson(g, a, b, intervals);
  if (typeof a !== 'number' || typeof b !== 'number') {
    throw new TypeError(
      `${fn}: the method "gauss" takes plain numbers; use another for quantities`
    );
  }
  return gaussQuad(f as (x: number) => number, a, b, Math.max(6, intervals));
}
