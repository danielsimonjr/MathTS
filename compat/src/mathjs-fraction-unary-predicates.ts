/**
 * mathjs 15.3.0 reads fraction.js fields (`s`, `n`, `d`) in predicate kernels;
 * MathTS factories call core Fraction APIs (`isPositive()`, …). Shim the compat
 * surface so mathjs-tagged fraction.js instances follow mathjs rules (#1779 / G03).
 */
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

const FRACTION_TO_BIGNUMBER_ERROR =
  'Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.';

function mathjsFractionIsPrime(_x: MathjsFraction): never {
  throw new TypeError(FRACTION_TO_BIGNUMBER_ERROR);
}

/** Copy own typed-function descriptors onto a compatibility wrapper. */
export function withTypedSurface<T extends object>(shim: T, typedFn: object): T {
  for (const key of Reflect.ownKeys(typedFn)) {
    if (key === 'prototype') continue;
    const desc = Object.getOwnPropertyDescriptor(typedFn, key);
    if (desc) Object.defineProperty(shim, key, desc);
  }
  return shim;
}

/** Unary typed shim: mathjs `Fraction` args use mathjs fraction.js predicates. */
export function wrapUnaryForMathjsFraction(
  fn: TypedFunction,
  onFraction: (x: MathjsFraction) => unknown
): TypedFunction {
  const shim = function (this: unknown, ...args: unknown[]): unknown {
    if (args.length === 1 && isMathjsFraction(args[0])) {
      return onFraction(args[0]);
    }
    if (args.length === 1 && isCollection(args[0])) {
      return deepMap(args[0], (element: unknown) => shim(element));
    }
    return fn.apply(this, args);
  };
  return withTypedSurface(shim, fn) as TypedFunction;
}

export const compatFractionIsPositive = mathjsFractionIsPositive;
export const compatFractionIsNegative = mathjsFractionIsNegative;
export const compatFractionIsInteger = mathjsFractionIsInteger;
export const compatFractionIsZero = mathjsFractionIsZero;
export const compatFractionIsPrime = mathjsFractionIsPrime;
