/**
 * First-order propagation of a covariance matrix through a function.
 *
 * @packageDocumentation
 */

import type { AroundValue } from './around-value.js';
import type { UnitInstance } from './unit-types.js';

/** Vector of uncertain values with their covariance, made by `VectorAround`. */
export interface VectorAroundValue {
  /** Brand tag for {@link isVectorAround}. */
  readonly isVectorAround: true;
  /** Nominal values (numbers or Units). */
  readonly value: readonly (number | UnitInstance)[];
  /** Standard uncertainty of each component, in the unit of that component. */
  readonly uncertainty: readonly number[];
  /** Covariance matrix; entry `(i, j)` counts the product of the units of the components. */
  readonly covariance: readonly (readonly number[])[];
  /** Correlation matrix; a component without uncertainty has correlation 0 with the others. */
  readonly correlation: readonly (readonly number[])[];
  /** Unit string of each component (`''` for a plain number). */
  readonly unit: readonly string[];
  /** The components as {@link AroundValue}s, which carry no correlation. */
  toArray(): AroundValue[];
  /** Human-readable representation `{x1 ± d1, x2 ± d2}`. */
  toString(): string;
}

/**
 * Type guard for {@link VectorAroundValue}.
 *
 * @param value - Candidate value
 * @returns `true` if `value` was created by `VectorAround`
 */
export function isVectorAround(value: unknown): value is VectorAroundValue {
  return (
    value !== null &&
    typeof value === 'object' &&
    'isVectorAround' in value &&
    value.isVectorAround === true
  );
}

/**
 * Value and standard uncertainty of `f` at correlated values, to first order: the variance is
 * `gᵀ C g`, with `g` the gradient of `f` by central differences.
 *
 * @param f - Function of the components, as numbers in the units of the components
 * @param v - The correlated values
 * @returns The value of `f` at the nominal values and its standard uncertainty
 * @throws TypeError when `f` does not return a number
 * @throws RangeError when `f` is not finite near the values
 */
export function propagateCovariance(
  f: (...x: number[]) => number,
  v: VectorAroundValue
): { value: number; uncertainty: number } {
  const evaluate = (x: readonly number[]): number => {
    const y: unknown = f(...x);
    if (typeof y !== 'number') {
      throw new TypeError('AroundReplace: the function must return a number');
    }
    if (!Number.isFinite(y)) {
      throw new RangeError('AroundReplace: the function must be finite near the values');
    }
    return y;
  };
  const x = v.value.map((e, i) =>
    typeof e === 'number' ? e : Number(e.toNumeric(v.unit[i] as string))
  );
  const gradient = x.map((xi, i) => {
    const sigma = v.uncertainty[i]!;
    if (sigma === 0) return 0;
    // The step at which the rounding and the truncation errors of a central difference balance.
    const h = Math.cbrt(Number.EPSILON) * Math.max(Math.abs(xi), sigma);
    const [hi, lo] = [xi + h, xi - h];
    const shifted = (t: number): number[] => x.map((e, j) => (j === i ? t : e));
    return (evaluate(shifted(hi)) - evaluate(shifted(lo))) / (hi - lo);
  });
  const variance = gradient.reduce(
    (s, gi, i) => s + gi * v.covariance[i]!.reduce((t, c, j) => t + c * gradient[j]!, 0),
    0
  );
  // Rounding can leave the variance of a cancelling combination just below zero.
  return { value: evaluate(x), uncertainty: Math.sqrt(Math.max(variance, 0)) };
}
