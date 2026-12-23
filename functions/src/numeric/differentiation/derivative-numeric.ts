/**
 * The numeric derivative of a black-box function, for numbers and for quantities with units.
 *
 * @packageDocumentation
 */

import type { UnitInstance } from '@danielsimonjr/mathts-core';
import {
  attachDerivativeUnit,
  createUnitCallbackAdapter,
  normalizeScalarUnit,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';
import { riddersDerivative, type RiddersDerivativeOptions } from './differentiate.js';

/**
 * The derivative of order `order` of any function of one variable, by Ridders' extrapolation.
 *
 * `f` is called with plain numbers, or with quantities when `x` is one, so it needs no typed or
 * dual arithmetic. The result has the units of `f` over those of `x`, once per order. Use
 * {@link riddersDerivative} for the error estimate, and `derivative` for a formula.
 *
 * @param f - The function
 * @param x - The point: a number, or a quantity such as `unit(2, 's')`
 * @param order - Order of the derivative, a positive integer. Default 1
 * @param options - `h` (first step), `tol`, `atol`, `maxIter`, `stepFactor`, `direction`
 * @returns The derivative
 * @throws TypeError when `f` is not a function or gives a value that is no number or quantity
 * @throws RangeError when the function has no finite derivative there
 *
 * @example
 * ```ts
 * derivativeNumeric(Math.sin, 0); // 1
 * derivativeNumeric((x) => x ** 4, 2, 3); // 48
 * ```
 */
export function derivativeNumeric(
  f: (x: number) => number,
  x: number,
  order?: number,
  options?: Omit<RiddersDerivativeOptions, 'order'>
): number;
export function derivativeNumeric(
  f: (x: never) => unknown,
  x: NumericOrUnit,
  order?: number,
  options?: Omit<RiddersDerivativeOptions, 'order'>
): NumericOrUnit;
export function derivativeNumeric(
  f: (x: never) => unknown,
  x: NumericOrUnit,
  order: number = 1,
  options: Omit<RiddersDerivativeOptions, 'order'> = {}
): NumericOrUnit {
  const fn = 'derivativeNumeric';
  if (typeof f !== 'function') throw new TypeError(`${fn}: f must be a function`);
  const { value, unit } = normalizeScalarUnit(fn, x, 'x');
  if (!Number.isFinite(value)) throw new RangeError(`${fn}: x must be finite`);
  if (!Number.isInteger(order) || order < 1) {
    throw new RangeError(`${fn}: order must be a positive integer`);
  }
  const adapter = createUnitCallbackAdapter(fn, f, unit, 'f');
  const slope = bestSlope((t) => adapter.call(t), value, { ...options, order });
  if (slope === undefined) {
    throw new RangeError(`${fn}: found no finite derivative of order ${order} at ${String(x)}`);
  }
  let result: NumericOrUnit = attachDerivativeUnit(slope, adapter.getYUnit() ?? null, unit);
  for (let i = 1; i < order && unit !== null; i++) {
    result =
      typeof result === 'number'
        ? attachDerivativeUnit(result, null, unit)
        : overUnit(result, unit);
  }
  return result;
}

/** First steps relative to the default one: a pole near `x` needs a small step. */
const STEP_SCALES = [1, 0.3, 0.1, 0.03, 0.01] as const;

/** The derivative with the smallest error estimate, or `undefined` when none is usable. */
function bestSlope(
  f: (x: number) => number,
  x: number,
  options: RiddersDerivativeOptions & { order: number }
): number | undefined {
  const { h, order } = options;
  const size = Math.max(1, Math.abs(x));
  const first = order === 1 ? 0.1 * size : 0.05 ** (1 / order) * size;
  let best: { value: number; error: number } | undefined;
  for (const scale of h === undefined ? STEP_SCALES : [1]) {
    const run = riddersDerivative(f, x, { ...options, h: h ?? first * scale });
    if (Number.isFinite(run.value) && run.error < (best?.error ?? Infinity)) best = run;
    if (run.converged) break;
  }
  // An estimate this rough is no derivative: the function is noisy or has a pole at x.
  return best && best.error <= 1e-3 * (1 + Math.abs(best.value)) ? best.value : undefined;
}

/** `value` divided by one of `unit`; a ratio without dimension is a number. */
function overUnit(value: UnitInstance, unit: UnitInstance): NumericOrUnit {
  const { value: size, unit: own } = normalizeScalarUnit('derivativeNumeric', value, 'f');
  return attachDerivativeUnit(size, own, unit);
}
