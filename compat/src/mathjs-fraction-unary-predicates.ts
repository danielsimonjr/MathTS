import { FRACTION_TO_BIGNUMBER_ERROR } from './fraction-conversion-diagnostic.js';
/**
 * mathjs 15.3.0 reads fraction.js fields (`s`, `n`, `d`) in predicate kernels;
 * MathTS factories call core Fraction APIs (`isPositive()`, …). Shim the compat
 * surface so mathjs-tagged fraction.js instances follow mathjs rules (#1779 / G03).
 */
import { setFunctionMetadata, withTypedSurface } from './function-metadata.js';
import type { TypedFunction } from '@danielsimonjr/mathts-core';
import { isMatrix } from '@danielsimonjr/mathts-core';
import { deepMap } from '@danielsimonjr/mathts-core/internal';
import { isMathjsFraction, type MathjsFraction } from './mathjs-fraction-class.js';

function isCollection(value: unknown): boolean {
  return Array.isArray(value) || isMatrix(value);
}

function bigintField(value: unknown): bigint {
  return typeof value === 'bigint' ? value : BigInt(value as number | string);
}

function mathjsFractionIsPositive(x: MathjsFraction): boolean {
  const s = bigintField(x.s);
  const n = bigintField(x.n);
  return s > 0n && n > 0n;
}

function mathjsFractionIsNegative(x: MathjsFraction): boolean {
  return bigintField(x.s) < 0n;
}

function mathjsFractionIsInteger(x: MathjsFraction): boolean {
  return bigintField(x.d) === 1n;
}

function mathjsFractionIsZero(x: MathjsFraction): boolean {
  return bigintField(x.n) === 0n;
}

function mathjsFractionIsPrime(_x: MathjsFraction): never {
  throw new TypeError(FRACTION_TO_BIGNUMBER_ERROR);
}

/** Unary typed shim: mathjs `Fraction` args use mathjs fraction.js predicates. */
export function wrapUnaryForMathjsFraction<
  S extends ((...args: never[]) => unknown) & {
    signatures: Record<string, (...args: never[]) => unknown>;
  },
>(
  fn: S,
  onFraction: (x: MathjsFraction) => unknown
): ((...args: unknown[]) => unknown) & Pick<TypedFunction, 'signatures'> {
  const shim = function (this: unknown, value: unknown): unknown {
    if (arguments.length === 1) {
      if (isMathjsFraction(value)) return onFraction(value);
      if (isCollection(value)) return deepMap(value, (element: unknown) => shim(element));
    }
    return Reflect.apply(fn, this, arguments);
  };
  return setFunctionMetadata(withTypedSurface(shim, fn), 'length', 2);
}

export const compatFractionIsPositive = mathjsFractionIsPositive;
export const compatFractionIsNegative = mathjsFractionIsNegative;
export const compatFractionIsInteger = mathjsFractionIsInteger;
export const compatFractionIsZero = mathjsFractionIsZero;
export const compatFractionIsPrime = mathjsFractionIsPrime;
