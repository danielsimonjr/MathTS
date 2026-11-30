/**
 * G06 — mathjs-parity adapters over the typed surface (#1554).
 *
 * The critical libraries keep their native behavior. These compat-only
 * adapters reproduce what mathjs 15.3.0 does differently at the compat
 * surface: `bernoulli` keeps BigNumber / Fraction inputs (and `config.number`
 * through `evaluate`) instead of collapsing to `number`,
 * and the foreign-oracle scalars (mathjs-package instances) reach the compat
 * relational / unary surface instead of being brand-rejected.
 */

import {
  isMathjsFraction,
  mathjsFractionClass,
  type MathjsFraction,
} from './mathjs-fraction-class.js';
import {
  FRACTION_TO_BIGNUMBER_ERROR,
  isBigNumberLike,
  isComplexLike,
  isFractionLike,
  isOwnBigNumber,
  keepSurface,
} from './mathjs-parity-g02.js';
import type { Fraction as CompatFractionType } from '@danielsimonjr/mathts-core';
import type { CompatBigNumberInstance as CompatBigNumberType } from './bignumber.js';

type AnyFn = (...args: unknown[]) => unknown;

/** The compat BigNumber constructor. */
type BigNumberCtor = new (v?: number | string | bigint) => CompatBigNumberType;

/** The compat Fraction constructor (numerator / denominator bigints). */
type FractionCtor = new (n: bigint, d: bigint) => CompatFractionType;

/** mathjs `bernoulli` rejects a non-integer or negative index with this message. */
export const BERNOULLI_INDEX_ERROR = 'Bernoulli index must be nonnegative integer';

/** mathjs `compare` throws this for any Complex operand. */
export const COMPLEX_ORDERING_ERROR = 'No ordering relation is defined for complex numbers';

// =============================================================================
// #1554 — bernoulli keeps the index type
// =============================================================================

/** Dependencies of the compat `bernoulli`, taken from the compat instance surface. */
export interface CompatBernoulliDependencies {
  /** The shared foreign-scalar converter (oracle values in, compat values out). */
  convert: (v: unknown) => unknown;
  BigNumberClass: BigNumberCtor;
  FractionClass: FractionCtor;
  /** The instance precision, for the BigNumber cache identity (mathjs `config.precision`). */
  precision: () => number;
}

/** One cached cotangent-coefficient triple: [a_n, prefactor, B_2n]. */
type BernoulliTriple<T> = [T, T, T];

/**
 * The mathjs `_bernoulli` recurrence (https://math.stackexchange.com/a/2844337),
 * ported verbatim with the numeric operations passed in. The cache is
 * 1-indexed like the mathjs original: slot 0 stays unused, slot i holds the
 * cotangent coefficient, prefactor, and Bernoulli number B_2i for index 2i.
 */
function bernoulliCore<T>(
  index: number,
  promote: (n: number) => T,
  cache: (BernoulliTriple<T> | undefined)[],
  plus: (a: T, b: T) => T,
  times: (a: T, b: T) => T,
  divide: (a: T, b: T) => T
): T {
  if (index === 0) return promote(1);
  if (index === 1) return divide(promote(-1), promote(2));
  if (index % 2 === 1) return promote(0);
  const one = promote(1);
  if (cache.length === 1) {
    cache.push([divide(one, promote(-3)), divide(one, promote(-2)), divide(one, promote(6))]);
  }
  const half = index / 2;
  const zero = promote(0);
  const two = promote(2);
  while (cache.length <= half) {
    const i = cache.length; // next cotangent coefficient to compute
    const lim = Math.floor((i + 1) / 2);
    let a = zero;
    for (let m = 1; m < lim; ++m) {
      a = plus(a, times(cache[m]![0], cache[i - m]![0]));
    }
    a = times(a, two);
    if (i % 2 === 0) a = plus(a, times(cache[lim]![0], cache[lim]![0]));
    a = divide(a, promote(-(2 * i + 1)));
    const prefactor = divide(times(cache[i - 1]![1], promote(-i * (2 * i - 1))), two);
    cache.push([a, prefactor, times(prefactor, a)]);
  }
  return cache[half]![2];
}

/** The exact Fraction bernoulli cache (mathjs `fractionCache`). */
const fractionCache: (BernoulliTriple<CompatFractionType> | undefined)[] = [undefined];
/** The float bernoulli cache (mathjs `numberCache`). */
const numberCache: (BernoulliTriple<number> | undefined)[] = [undefined];
/** The BigNumber bernoulli caches, one per precision (mathjs `bigCache`). */
const bigCaches = new Map<number, (BernoulliTriple<CompatBigNumberType> | undefined)[]>();

function bernoulliIndex(x: unknown): number {
  const index = Number(x);
  if (index < 0 || !Number.isInteger(index)) throw new RangeError(BERNOULLI_INDEX_ERROR);
  return index;
}

/**
 * mathjs `bernoulli`: a number index keeps the native number path; a bigint or
 * Fraction index returns the exact Fraction; a BigNumber index returns a
 * BigNumber at the instance precision. The native compat surface collapses
 * every input to a number, so the compat surface reproduces the mathjs
 * signatures here. A non-integer or negative index throws the mathjs message.
 */
export function createCompatBernoulli(native: AnyFn, deps: CompatBernoulliDependencies): AnyFn {
  const { convert, BigNumberClass, FractionClass, precision } = deps;
  const bernoulliFraction = (index: number): CompatFractionType =>
    bernoulliCore(
      index,
      (n) => new FractionClass(BigInt(n), 1n),
      fractionCache,
      (a, b) => a.add(b) as CompatFractionType,
      (a, b) => a.mul(b) as CompatFractionType,
      (a, b) => a.div(b) as CompatFractionType
    );
  const bernoulliBig = (index: number): CompatBigNumberType => {
    const atPrecision = precision();
    let cache = bigCaches.get(atPrecision);
    if (cache === undefined) {
      cache = [undefined];
      bigCaches.set(atPrecision, cache);
    }
    return bernoulliCore(
      index,
      (n) => new BigNumberClass(n),
      cache,
      (a, b) => a.add(b) as CompatBigNumberType,
      (a, b) => a.mul(b) as CompatBigNumberType,
      (a, b) => a.div(b) as CompatBigNumberType
    );
  };
  const bernoulliNumber = (index: number): number =>
    bernoulliCore(
      index,
      (n) => n,
      numberCache,
      (a, b) => a + b,
      (a, b) => a * b,
      (a, b) => a / b
    );
  return keepSurface(native, (...args: unknown[]): unknown => {
    const converted = args.map(convert);
    if (converted.length !== 1) {
      return native(...converted);
    }
    const x = converted[0];
    if (typeof x === 'number') {
      return bernoulliNumber(bernoulliIndex(x));
    }
    if (typeof x === 'bigint' || isFractionLike(x)) {
      return bernoulliFraction(bernoulliIndex(x));
    }
    if (isOwnBigNumber(x) || isBigNumberLike(x)) {
      return bernoulliBig(bernoulliIndex(x));
    }
    return native(x);
  });
}

// =============================================================================
// #1554 — compare rejects Complex the way mathjs does
// =============================================================================

function hasBigNumberLike(x: unknown): boolean {
  return isOwnBigNumber(x) || isBigNumberLike(x);
}

function mixedFractionBigNumber(a: unknown, b: unknown): boolean {
  return (hasBigNumberLike(a) && isFractionLike(b)) || (isFractionLike(a) && hasBigNumberLike(b));
}

/**
 * mathjs `compare` throws `No ordering relation is defined for complex numbers`
 * for a Complex operand and rejects mixed BigNumber / Fraction pairs with the
 * implicit-conversion error. The wrapper converts foreign scalars first.
 */
export function compareMathjsFractionSign(a: unknown, b: unknown): number {
  return compareWithMathjsFractions(a, b).valueOf();
}

function compareWithMathjsFractions(a: unknown, b: unknown): MathjsFraction {
  const left = isMathjsFraction(a)
    ? a
    : (new mathjsFractionClass(a as number | string) as MathjsFraction);
  const right = isMathjsFraction(b)
    ? b
    : (new mathjsFractionClass(b as number | string) as MathjsFraction);
  const cmp = left.compare(right);
  if (cmp === 0) return new mathjsFractionClass(0, 1) as MathjsFraction;
  if (cmp > 0) return new mathjsFractionClass(1, 1) as MathjsFraction;
  return new mathjsFractionClass(-1, 1) as MathjsFraction;
}

/** `compare` with mathjs fraction.js sign results and foreign-scalar conversion. */
export function createCompatCompare(native: AnyFn, convert: (v: unknown) => unknown): AnyFn {
  return keepSurface(native, (...args: unknown[]): unknown => {
    const converted = args.map(convert);
    for (const arg of converted) {
      if (isComplexLike(arg)) throw new TypeError(COMPLEX_ORDERING_ERROR);
    }
    if (converted.length >= 2 && mixedFractionBigNumber(converted[0], converted[1])) {
      throw new TypeError(FRACTION_TO_BIGNUMBER_ERROR);
    }
    if (
      converted.length === 2 &&
      (isMathjsFraction(converted[0]) || isMathjsFraction(converted[1]))
    ) {
      return compareWithMathjsFractions(converted[0], converted[1]);
    }
    return native(...converted);
  });
}
