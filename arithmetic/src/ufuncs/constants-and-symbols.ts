/**
 * Mathematical constants and Mathematica extended symbolic quantities:
 * `eulerGamma`, `glaisher`, `khinchin`, `goldenAngle`, `degreeRad`, `champernowneNumber`,
 * `directedInfinity`, `complexInfinity`, `indeterminate`, `undefinedValue`.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';

// =============================================================================
// Mathematical Constants
// =============================================================================

/**
 * Euler-Mascheroni constant `gamma = lim_{n->inf} (H_n - ln n) ~ 0.5772156649015329`
 * (NumPy `euler_gamma`, Mathematica `EulerGamma`).
 */
export const eulerGamma = 0.5772156649015329;

/**
 * Glaisher-Kinkelin constant `A ~ 1.2824271291006226` (Mathematica `Glaisher`).
 */
export const glaisher = 1.2824271291006226;

/**
 * Khinchin's constant `K_0 ~ 2.6854520010653062` (Mathematica `Khinchin`).
 */
export const khinchin = 2.6854520010653062;

/**
 * Golden angle `(3 - sqrt(5)) * pi = 2*pi / phi^2 ~ 2.3999632297286535` radians
 * (Mathematica `GoldenAngle`).
 */
export const goldenAngle = (3 - Math.sqrt(5)) * Math.PI;

/**
 * Number of radians in one degree: `pi / 180 ~ 0.017453292519943295`
 * (Mathematica `Degree`; named `degreeRad` because `degree` is polynomial degree in MathTS).
 */
export const degreeRad = Math.PI / 180;

/**
 * Compute the Champernowne constant `C_b` in integer base `b >= 2` (Mathematica `ChampernowneNumber`).
 *
 * Formed by concatenating the base-`b` representations of the positive integers `1, 2, 3, ...`
 * after the radix point (`champernowneNumber(10) === 0.12345678910111214`).
 *
 * @param base - Integer radix `>= 2` (default `10`).
 * @returns IEEE-754 float64 value of `C_base` (or `NaN` when `base` is `NaN`).
 * @throws RangeError when `base` is not an integer `>= 2`.
 */
export function champernowneNumber(base: number = 10): number {
  if (Number.isNaN(base)) return NaN;
  if (!Number.isInteger(base) || base < 2) {
    throw new RangeError(`champernowneNumber: base must be an integer >= 2 (got ${base})`);
  }
  let sum = 0;
  let weight = 1;
  const invBase = 1 / base;
  let n = 1;
  // Accumulate digits until remaining contributions fall below IEEE-754 float64 precision.
  while (weight > 1e-18) {
    // Extract base-`base` digits of `n` (MSB first).
    const digits: number[] = [];
    let tmp = n;
    while (tmp > 0) {
      digits.push(tmp % base);
      tmp = Math.floor(tmp / base);
    }
    for (let i = digits.length - 1; i >= 0; i--) {
      weight *= invBase;
      sum += digits[i] * weight;
      if (weight <= 1e-18) break;
    }
    n++;
  }
  return sum;
}

// =============================================================================
// Extended Symbolic Quantities (Mathematica DirectedInfinity / ComplexInfinity / Indeterminate / Undefined)
// =============================================================================

/**
 * Representation of a directed infinity in the complex plane (Mathematica `DirectedInfinity`).
 * When `direction` is `null`, represents `ComplexInfinity` (infinite magnitude, undetermined phase).
 */
export interface DirectedInfinityValue {
  readonly kind: 'DirectedInfinity';
  /** Unit-magnitude complex direction, or `null` for `ComplexInfinity`. */
  readonly direction: Complex | null;
  /** Negate the direction (`ComplexInfinity` stays `ComplexInfinity`). */
  negate(): DirectedInfinityValue;
  /** Convert to IEEE-754 number (`Infinity`, `-Infinity`, or `NaN` for non-real/complex infinity). */
  toNumber(): number;
  /** String form (`Infinity`, `-Infinity`, `ComplexInfinity`, or `DirectedInfinity(...)`). */
  toString(): string;
}

/** Representation of an indeterminate value (Mathematica `Indeterminate`). */
export interface IndeterminateValue {
  readonly kind: 'Indeterminate';
  /** Convert to IEEE-754 `NaN`. */
  valueOf(): number;
  /** Returns `'Indeterminate'`. */
  toString(): string;
}

/** Representation of an undefined symbolic value (Mathematica `Undefined`). */
export interface UndefinedValue {
  readonly kind: 'Undefined';
  /** Convert to IEEE-754 `NaN`. */
  valueOf(): number;
  /** Returns `'Undefined'`. */
  toString(): string;
}

function makeDirectedInfinity(dir: Complex | null): DirectedInfinityValue {
  return Object.freeze({
    kind: 'DirectedInfinity' as const,
    direction: dir,
    negate(): DirectedInfinityValue {
      if (dir === null) return complexInfinity;
      return makeDirectedInfinity(new Complex(-dir.re, -dir.im));
    },
    toNumber(): number {
      if (dir === null) return NaN;
      if (dir.im === 0) return dir.re > 0 ? Infinity : -Infinity;
      return NaN;
    },
    toString(): string {
      if (dir === null) return 'ComplexInfinity';
      if (dir.im === 0) return dir.re > 0 ? 'Infinity' : '-Infinity';
      return `DirectedInfinity(${dir.toString()})`;
    },
  });
}

/**
 * Infinite quantity with undetermined complex phase (Mathematica `ComplexInfinity`, i.e. `DirectedInfinity[]`).
 */
export const complexInfinity: DirectedInfinityValue = makeDirectedInfinity(null);

/**
 * Construct a directed infinity in the complex direction `z / |z|` (Mathematica `DirectedInfinity`).
 *
 * Passing no argument or `0` returns {@link complexInfinity}.
 *
 * @param direction - Real or `Complex` direction vector (optional; `0` or omitted gives `complexInfinity`).
 * @returns Frozen {@link DirectedInfinityValue}.
 * @throws RangeError when `direction` has a `NaN` component.
 */
export function directedInfinity(direction?: number | Complex): DirectedInfinityValue {
  if (direction === undefined) return complexInfinity;
  if (typeof direction === 'number') {
    if (Number.isNaN(direction)) {
      throw new RangeError('directedInfinity: direction cannot be NaN');
    }
    if (direction === 0) return complexInfinity;
    return makeDirectedInfinity(new Complex(direction > 0 ? 1 : -1, 0));
  }
  if (isComplex(direction)) {
    if (Number.isNaN(direction.re) || Number.isNaN(direction.im)) {
      throw new RangeError('directedInfinity: direction cannot contain NaN');
    }
    const mag = direction.abs();
    if (mag === 0) return complexInfinity;
    return makeDirectedInfinity(new Complex(direction.re / mag, direction.im / mag));
  }
  throw new TypeError(
    `directedInfinity: expected number, Complex, or undefined (got ${typeof direction})`
  );
}

/**
 * Symbolic indeterminate quantity representing expressions such as `0/0` or `Infinity - Infinity`
 * (Mathematica `Indeterminate`).
 */
export const indeterminate: IndeterminateValue = Object.freeze({
  kind: 'Indeterminate' as const,
  /** Numeric primitive coercion returning `NaN`. */
  valueOf(): number {
    return NaN;
  },
  /** Returns `'Indeterminate'`. */
  toString(): string {
    return 'Indeterminate';
  },
});

/**
 * Symbolic undefined quantity representing values outside a function's domain
 * (Mathematica `Undefined`; named `undefinedValue` to avoid shadowing JS `undefined`).
 */
export const undefinedValue: UndefinedValue = Object.freeze({
  kind: 'Undefined' as const,
  /** Numeric primitive coercion returning `NaN`. */
  valueOf(): number {
    return NaN;
  },
  /** Returns `'Undefined'`. */
  toString(): string {
    return 'Undefined';
  },
});
