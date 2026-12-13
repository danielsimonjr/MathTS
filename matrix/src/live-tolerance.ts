/**
 * Tolerant scalar equality at the tolerance of the ACTIVE config (#1844).
 *
 * `relTol` and `absTol` are read on every call from the live config: the process-wide
 * `config()` values, or those of a `runWithConfig` overlay while one is active. The typed
 * fast paths of the relational functions (`equal`, `larger`, `compare`, ...) call these
 * helpers, so no row holds a tolerance captured when the module loaded.
 */
import type { BigNumber, Complex, Fraction } from '@danielsimonjr/mathts-core';
import {
  nearlyEqualBigNumber as bigNearlyEqual,
  nearlyEqual,
  type ConfigOptions,
} from '@danielsimonjr/mathts-core/internal';
import {
  complexEquals,
  type TypedFunction,
  liveAbsTol,
  liveRelTol,
} from '@danielsimonjr/mathts-core/factory-substrate';

/** True when two numbers are equal within the active `relTol` / `absTol`. */
export function tolEqualNumber(x: number, y: number): boolean {
  return nearlyEqual(x, y, liveRelTol(), liveAbsTol());
}

/** True when two BigNumbers are equal, exactly or within the active `relTol` / `absTol`. */
export function tolEqualBigNumber(x: BigNumber, y: BigNumber): boolean {
  return x.equals(y) || bigNearlyEqual(x, y, liveRelTol(), liveAbsTol());
}

/** True when the real and the imaginary parts are equal within the active tolerance. */
export function tolEqualComplex(x: Complex, y: Complex): boolean {
  const relTol = liveRelTol();
  const absTol = liveAbsTol();
  return nearlyEqual(x.re, y.re, relTol, absTol) && nearlyEqual(x.im, y.im, relTol, absTol);
}

// Type definitions for compareUnits
interface UnitType {
  equalBase(other: UnitType): boolean;
  valueType(): string;
  value: unknown;
}

/** Compare matching unit dimensions using the caller's scalar signatures. */
export function unitComparisonRow(typed: TypedFunction) {
  return {
    'Unit, Unit': typed.referToSelf((self: TypedFunction) => (x: unknown, y: unknown): unknown => {
      const unitX = x as UnitType;
      const unitY = y as UnitType;
      if (!unitX.equalBase(unitY)) {
        throw new Error('Cannot compare units with different base');
      }
      const fn = typed.find(self, [unitX.valueType(), unitY.valueType()]);
      return fn ? fn(unitX.value, unitY.value) : undefined;
    }),
  };
}

/** Scalar equality used by matrix algorithms and the host's equality factory. */
export function scalarEquality(typed: TypedFunction, config: ConfigOptions): TypedFunction {
  const compareUnits = unitComparisonRow(typed);
  return typed(
    'equalScalar',
    {
      'boolean, boolean': function (x: boolean, y: boolean): boolean {
        return x === y;
      },

      'number, number': function (x: number, y: number): boolean {
        return nearlyEqual(x, y, config.relTol, config.absTol);
      },

      'BigNumber, BigNumber': function (x: BigNumber, y: BigNumber): boolean {
        return x.equals(y) || bigNearlyEqual(x, y, config.relTol, config.absTol);
      },

      'bigint, bigint': function (x: bigint, y: bigint): boolean {
        return x === y;
      },

      'Fraction, Fraction': function (x: Fraction, y: Fraction): boolean {
        return x.equals(y);
      },

      'Complex, Complex': function (x: Complex, y: Complex): boolean {
        return complexEquals(x, y, config.relTol, config.absTol);
      },
    },
    compareUnits
  );
}

/** Promote the Fraction in mixed comparisons, including nonfinite decimal operands. */
export function mixedOrderRows<F, B>(decimal: (x: F) => B, compare: (a: B, b: B) => unknown) {
  return {
    'Fraction, BigNumber': (x: F, y: B) => compare(decimal(x), y),
    'BigNumber, Fraction': (x: B, y: F) => compare(x, decimal(y)),
  };
}
