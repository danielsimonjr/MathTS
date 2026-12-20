import { FRACTION_TO_BIGNUMBER_ERROR } from './fraction-conversion-diagnostic.js';
/**
 * mathjs 15.3.0 reads fraction.js fields (`s`, `n`, `d`) in predicate kernels;
 * MathTS factories call core Fraction APIs (`isPositive()`, …). Shim the compat
 * surface so mathjs-tagged fraction.js instances follow mathjs rules (#1779 / G03).
 */
import { setFunctionMetadata, withTypedSurface } from '../function-metadata.js';
import type { TypedFunction } from '@danielsimonjr/mathts-core';
import { deepMap, isCollection } from '@danielsimonjr/mathts-core/internal';
import { isCompatFractionValue, type CompatFractionValue } from './fraction-class.js';

function bigintField(value: unknown): bigint {
  return typeof value === 'bigint' ? value : BigInt(value as number | string);
}

function fractionJsIsPositive(x: CompatFractionValue): boolean {
  const s = bigintField(x.s);
  const n = bigintField(x.n);
  return s > 0n && n > 0n;
}

function fractionJsIsNegative(x: CompatFractionValue): boolean {
  return bigintField(x.s) < 0n;
}

function fractionJsIsInteger(x: CompatFractionValue): boolean {
  return bigintField(x.d) === 1n;
}

function fractionJsIsZero(x: CompatFractionValue): boolean {
  return bigintField(x.n) === 0n;
}

function fractionJsIsPrime(_x: CompatFractionValue): never {
  throw new TypeError(FRACTION_TO_BIGNUMBER_ERROR);
}

/** Unary typed shim: mathjs `Fraction` args use mathjs fraction.js predicates. */
export function wrapUnaryForCompatFraction<
  S extends ((...args: never[]) => unknown) & {
    signatures: Record<string, (...args: never[]) => unknown>;
  },
>(
  fn: S,
  onFraction: (x: CompatFractionValue) => unknown
): ((...args: unknown[]) => unknown) & Pick<TypedFunction, 'signatures'> {
  const shim = function (this: unknown, value: unknown): unknown {
    if (arguments.length === 1) {
      if (isCompatFractionValue(value)) return onFraction(value);
      if (isCollection(value)) return deepMap(value, (element: unknown) => shim(element));
    }
    return Reflect.apply(fn, this, arguments);
  };
  return setFunctionMetadata(withTypedSurface(shim, fn), 'length', 2);
}

export const compatFractionIsPositive = fractionJsIsPositive;
export const compatFractionIsNegative = fractionJsIsNegative;
export const compatFractionIsInteger = fractionJsIsInteger;
export const compatFractionIsZero = fractionJsIsZero;
export const compatFractionIsPrime = fractionJsIsPrime;
