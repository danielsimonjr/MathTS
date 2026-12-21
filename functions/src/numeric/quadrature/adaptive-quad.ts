/**
 * Unit-aware `quad` / `quadValue` (#1603). The numeric Gauss-Kronrod kernel stays in
 * `@danielsimonjr/mathts-geometry` (exported there as `quadNumeric` /
 * `quadValueNumeric`); these wrappers strip Units on the way in and re-attach
 * integrand-unit times variable-unit on the way out. Infinite ranges use a change of variable before quadrature.
 *
 * @packageDocumentation
 */

import type { UnitInstance } from '@danielsimonjr/mathts-core';
import {
  type QuadOptions,
  type QuadResult,
  checkFiniteLimits,
  quadNumeric,
  quadValueNumeric,
} from '@danielsimonjr/mathts-geometry/internal';
import {
  attachIntegralUnit,
  createUnitCallbackAdapter,
  normalizeLimits,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';

export { type QuadOptions, type QuadResult, checkFiniteLimits };

/** Result of {@link quad} when limits or integrand carry physical Units. */
export interface UnitQuadResult {
  value: NumericOrUnit;
  error: NumericOrUnit;
  converged: boolean;
}

/** Map infinite intervals to open endpoints. G7-K15 only visits interior nodes. */
function finiteInterval(
  f: (x: number) => number,
  a: number,
  b: number
): [(x: number) => number, number, number] {
  if (typeof a !== 'number' || typeof b !== 'number') return [f, a, b];
  if (a > b && (a === Infinity || b === -Infinity)) return finiteInterval((x) => -f(x), b, a);
  if (a < b && b === Infinity) {
    if (a === -Infinity)
      return [(t) => (f(t / (1 - t * t)) * (1 + t * t)) / (1 - t * t) ** 2, -1, 1];
    return [(t) => f(a + t / (1 - t)) / (1 - t) ** 2, 0, 1];
  }
  if (a < b && a === -Infinity) return finiteInterval((x) => f(-x), -b, Infinity);
  // The numeric kernel validates NaN and equal infinite bounds.
  return [f, a, b];
}

export function quad(
  f: (x: number) => number,
  a: number,
  b: number,
  opts?: QuadOptions
): QuadResult;
export function quad(
  f: (x: UnitInstance) => UnitInstance,
  a: UnitInstance,
  b: UnitInstance,
  opts?: QuadOptions
): UnitQuadResult;
export function quad(
  f: (x: UnitInstance) => number,
  a: UnitInstance,
  b: UnitInstance,
  opts?: QuadOptions
): UnitQuadResult;
export function quad(
  f: (x: number) => UnitInstance,
  a: number,
  b: number,
  opts?: QuadOptions
): UnitQuadResult;
export function quad(
  f: (x: NumericOrUnit) => NumericOrUnit,
  a: NumericOrUnit,
  b: NumericOrUnit,
  opts?: QuadOptions
): QuadResult | UnitQuadResult;
/**
 * Adaptive quadrature with Unit support (#1603): Unit limits are converted to the
 * lower limit's unit, a Unit-returning integrand is stripped to that unit, and the
 * result and error estimate carry integrand-unit times variable-unit (a plain
 * number when that product is dimensionless). Numeric bounds can include either infinity.
 * For infinite bounds, a non-finite estimate raises RangeError. A finite estimate
 * can still have `converged: false` when the quadrature budget runs out.
 */
export function quad(
  f: (x: never) => unknown,
  a: NumericOrUnit,
  b: NumericOrUnit,
  opts?: QuadOptions
): QuadResult | UnitQuadResult {
  const { aNum, bNum, xUnit } = normalizeLimits('quad', a, b);
  const adapter = createUnitCallbackAdapter('quad', f, xUnit, 'integrand');
  const r = quadNumeric(...finiteInterval(adapter.call, aNum, bNum), opts);
  if ((!Number.isFinite(aNum) || !Number.isFinite(bNum)) && !Number.isFinite(r.value)) {
    throw new RangeError('quad: the improper integral estimate is not finite');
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
 * Integrate with {@link quad} and return the value, or throw a RangeError when
 * the result is not finite or the integral did not converge. With Unit limits or a
 * Unit-returning integrand the value carries integrand-unit times variable-unit (#1603).
 * @internal
 */
export function quadValue(
  name: string,
  f: (x: number) => number,
  a: number,
  b: number,
  opts?: QuadOptions
): number;
export function quadValue(
  name: string,
  f: (x: NumericOrUnit) => NumericOrUnit,
  a: NumericOrUnit,
  b: NumericOrUnit,
  opts?: QuadOptions
): NumericOrUnit;
export function quadValue(
  name: string,
  f: (x: never) => unknown,
  a: NumericOrUnit,
  b: NumericOrUnit,
  opts?: QuadOptions
): NumericOrUnit {
  const { aNum, bNum, xUnit } = normalizeLimits(name, a, b);
  const adapter = createUnitCallbackAdapter(name, f, xUnit, 'integrand');
  const val = quadValueNumeric(name, ...finiteInterval(adapter.call, aNum, bNum), opts);
  return attachIntegralUnit(val, adapter.getYUnit() ?? null, xUnit);
}
