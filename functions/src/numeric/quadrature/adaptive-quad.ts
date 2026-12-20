/**
 * Unit-aware `quad` / `quadValue` (#1603). The numeric Gauss-Kronrod kernel stays in
 * `@danielsimonjr/mathts-geometry` (exported there as `quadNumeric` /
 * `quadValueNumeric`); these wrappers strip Units on the way in and re-attach
 * integrand-unit times variable-unit on the way out. Plain-number calls delegate unchanged.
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
 * number when that product is dimensionless). Plain-number calls are unchanged.
 */
export function quad(
  f: (x: never) => unknown,
  a: NumericOrUnit,
  b: NumericOrUnit,
  opts?: QuadOptions
): QuadResult | UnitQuadResult {
  const { aNum, bNum, xUnit } = normalizeLimits('quad', a, b);
  const adapter = createUnitCallbackAdapter('quad', f, xUnit, 'integrand');
  const r = quadNumeric(adapter.call, aNum, bNum, opts);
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
  const val = quadValueNumeric(name, adapter.call, aNum, bNum, opts);
  return attachIntegralUnit(val, adapter.getYUnit() ?? null, xUnit);
}
