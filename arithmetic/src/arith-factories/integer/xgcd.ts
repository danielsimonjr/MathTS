import {
  BigNumber,
  Fraction,
  mathTyped,
  type BigNumber as Decimal,
} from '@danielsimonjr/mathts-core';
import { factory, type ConfigOptions } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';

const XGCD_INTEGER_MESSAGE = 'Parameters in function xgcd must be integer numbers';

/** Floored quotient `a / b` for the number and BigNumber xgcd paths (not mathjs `_xgcdBigint`). */
function floorDivBigInt(a: bigint, b: bigint): bigint {
  const q = a / b;
  return a % b !== 0n && a < 0n !== b < 0n ? q - 1n : q;
}

/**
 * Extended Euclid on bigints for **number** inputs (floored division). See the comment on
 * `xgcdBigIntTruncating` for the bigint-native path.
 */
function xgcdBigIntFloored(a: bigint, b: bigint): [bigint, bigint, bigint] {
  let x = 0n;
  let lastx = 1n;
  let y = 1n;
  let lasty = 0n;
  while (b !== 0n) {
    const q = floorDivBigInt(a, b);
    const r = a - q * b;
    const tx = x;
    x = lastx - q * x;
    lastx = tx;
    const ty = y;
    y = lasty - q * y;
    lasty = ty;
    a = b;
    b = r;
  }
  return a < 0n ? [-a, -lastx, -lasty] : [a, a !== 0n ? lastx : 0n, lasty];
}

/**
 * mathjs 15.3.0 `_xgcdBigint` (truncating `a / b`). Used when either operand is a bigint.
 */
function xgcdBigIntTruncating(a: bigint, b: bigint): [bigint, bigint, bigint] {
  // mathjs 15.3.0 `_xgcdBigint` (node_modules/mathjs/.../xgcd.js): truncating `a / b`, not floored.
  let x = 0n;
  let lastx = 1n;
  let y = 1n;
  let lasty = 0n;
  while (b !== 0n) {
    const q = a / b;
    const r = a - q * b;
    const tx = x;
    x = lastx - q * x;
    lastx = tx;
    const ty = y;
    y = lasty - q * y;
    lasty = ty;
    a = b;
    b = r;
  }
  return a < 0n ? [-a, -lastx, -lasty] : [a, a !== 0n ? lastx : 0n, lasty];
}

/**
 * `xgcd` of two BigNumbers. The three results are exact integers at every precision (a Bezout
 * coefficient has about as many digits as an operand, and a rounded one breaks `a*x + b*y = g`).
 * As in mathjs, the middle result of `xgcd(0, 0)` is the number 0.
 * @throws Error when an operand is NaN, Infinity or not an integer
 */
function xgcdBigNumber(a: BigNumber, b: BigNumber): [BigNumber, BigNumber | number, BigNumber] {
  if (!a.isInteger() || !b.isInteger()) throw new Error(XGCD_INTEGER_MESSAGE);
  const [g, x, y] = xgcdBigIntFloored(a.toBigInt(), b.toBigInt());
  return [BigNumber.fromBigInt(g), g === 0n ? 0 : BigNumber.fromBigInt(x), BigNumber.fromBigInt(y)];
}

/** The largest safe integer as a bigint. */
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

/**
 * `xgcd` of two numbers. The loop runs on bigints, so it is exact. A Bezout coefficient above
 * 2^53 does not convert to a number without rounding, and a rounded coefficient breaks
 * `a*x + b*y = g` (`xgcd(2^60, 3)`: y = -384307168202282325 becomes -384307168202282300).
 * The gcd always converts exactly: it is a power of two times a divisor of the odd parts of
 * the operands, which have at most 53 bits.
 * @throws Error when an operand is NaN, Infinity or not an integer
 * @throws RangeError when a coefficient is not a safe integer
 */
function xgcdNumber(a: number, b: number): [number, number, number] {
  if (!Number.isInteger(a) || !Number.isInteger(b)) throw new Error(XGCD_INTEGER_MESSAGE);
  const [g, x, y] = xgcdBigIntFloored(BigInt(a), BigInt(b));
  for (const c of [x, y]) {
    if (c > MAX_SAFE_BIGINT || c < -MAX_SAFE_BIGINT) {
      throw new RangeError(
        'A coefficient of xgcd is not a safe integer: use bigint or BigNumber operands for the exact result'
      );
    }
  }
  return [Number(g), Number(x), Number(y)];
}

/**
 * Extended greatest common divisor
 * Returns [gcd, x, y] where gcd = a*x + b*y (Bezout coefficients). The operands must be integers.
 * The results of two BigNumbers (or a BigNumber and a number) are BigNumbers. For two numbers a
 * coefficient above 2^53 throws a RangeError; bigint and BigNumber operands give it exactly.
 */
export const xgcd = mathTyped('xgcd', {
  'number, number': xgcdNumber,
  'bigint, bigint': (a: bigint, b: bigint): [bigint, bigint, bigint] => xgcdBigIntTruncating(a, b),
  'bigint, number': (a: bigint, b: number) => {
    if (!Number.isInteger(b)) throw new Error(`xgcd: second argument ${b} not an integer`);
    return xgcdBigIntTruncating(a, BigInt(b));
  },
  'number, bigint': (a: number, b: bigint) => {
    if (!Number.isInteger(a)) throw new Error(`xgcd: first argument ${a} not an integer`);
    return xgcdBigIntTruncating(BigInt(a), b);
  },
  'BigNumber, BigNumber': xgcdBigNumber,
  'BigNumber, number': (a: BigNumber, b: number) => xgcdBigNumber(a, BigNumber.fromNumber(b)),
  'number, BigNumber': (a: number, b: BigNumber) => xgcdBigNumber(BigNumber.fromNumber(a), b),
  // As in mathjs, the middle result of `xgcd(0, 0)` is the number 0.
  'Fraction, Fraction': (a: Fraction, b: Fraction): [Fraction, Fraction | number, Fraction] => {
    if (!a.isInteger() || !b.isInteger()) throw new Error(XGCD_INTEGER_MESSAGE);
    const [g, x, y] = xgcdBigIntFloored(a.numerator, b.numerator);
    return [new Fraction(g, 1n), g === 0n ? 0 : new Fraction(x, 1n), new Fraction(y, 1n)];
  },
});

interface XgcdDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
  matrix: (arr: unknown[]) => unknown;
  BigNumber?: new (value: string) => unknown;
}

const name = 'xgcd';
const dependencies = ['typed', 'config', 'matrix'];

function buildXgcd({ typed, config, matrix, BigNumber }: XgcdDependencies): TypedFunction {
  /**
   * Calculate the extended greatest common divisor for two values.
   * See https://en.wikipedia.org/wiki/Extended_Euclidean_algorithm.
   *
   * The values come from the typed `xgcd`, the one implementation of the package: its Bezout
   * coefficients are exact integers for a number, a bigint, a BigNumber or a Fraction. This
   * function wraps the result in a matrix, as mathjs does, unless `config.matrix` is `'Array'`.
   *
   * Syntax:
   *
   *    math.xgcd(a, b)
   *
   * Examples:
   *
   *    math.xgcd(8, 12)             // returns [4, -1, 1]
   *    math.gcd(8, 12)              // returns 4
   *    math.xgcd(36163, 21199)      // returns [1247, -7, 12]
   *
   * See also:
   *
   *    gcd, lcm
   *
   * @param {number | BigNumber | Fraction} a  An integer number
   * @param {number | BigNumber | Fraction} b  An integer number
   * @return {Array | Matrix}   Returns an array containing 3 integers `[div, m, n]`
   *                            where `div = gcd(a, b)` and `a*m + b*n = div`
   */
  const wrap = (a: unknown, b: unknown): unknown => {
    const res = (xgcd as (x: unknown, y: unknown) => unknown[])(a, b);
    const values =
      BigNumber && typeof a === 'object' ? res.map((value) => new BigNumber(String(value))) : res;
    return config.matrix === 'Array' ? values : matrix(values);
  };

  return typed(name, {
    'number, number': wrap,
    'bigint, bigint': wrap,
    'number, bigint': wrap,
    'bigint, number': wrap,
    'BigNumber, BigNumber': wrap,
    ...(!BigNumber && { 'Fraction, Fraction': wrap }),
  }) as TypedFunction;
}

export const createXgcd = /* #__PURE__ */ factory(name, dependencies, buildXgcd);
/** Extended Euclid using the floating-point operations of mathjs. */
function xgcdNumberFloat(a: number, b: number): number[] {
  if (!Number.isInteger(a) || !Number.isInteger(b)) {
    throw new Error('Parameters in function xgcd must be integer numbers');
  }
  let x = 1;
  let nextX = 0;
  let y = 0;
  let nextY = 1;
  while (b) {
    const quotient = Math.floor(a / b);
    [a, b] = [b, a - quotient * b];
    [x, nextX] = [nextX, x - quotient * nextX];
    [y, nextY] = [nextY, y - quotient * nextY];
  }
  return a < 0 ? [-a, -x, -y] : [a, a ? x : 0, y];
}

export const createSelectedXgcd = /* #__PURE__ */ factory(
  name,
  [...dependencies, 'BigNumber'],
  ({
    typed,
    config,
    matrix,
    BigNumber,
  }: Omit<XgcdDependencies, 'BigNumber'> & {
    BigNumber: new (value: number) => Decimal;
  }) => {
    const wrap = (values: unknown[]) => (config.matrix === 'Array' ? values : matrix(values));
    return typed(name, {
      'number, number': (a: number, b: number) => wrap(xgcdNumberFloat(a, b)),
      'bigint, bigint': (a: bigint, b: bigint) =>
        wrap((xgcd as (x: unknown, y: unknown) => unknown[])(a, b)),
      'number, bigint': (a: number, b: bigint) =>
        wrap((xgcd as (x: unknown, y: unknown) => unknown[])(a, b)),
      'bigint, number': (a: bigint, b: number) =>
        wrap((xgcd as (x: unknown, y: unknown) => unknown[])(a, b)),
      'BigNumber, BigNumber': (a: Decimal, b: Decimal) => {
        if (!a.isInteger() || !b.isInteger())
          throw new Error('Parameters in function xgcd must be integer numbers');
        let x = new BigNumber(1),
          nextX = new BigNumber(0);
        let y = new BigNumber(0),
          nextY = new BigNumber(1);
        while (!b.isZero()) {
          const quotient = a.div(b).floor();
          let remainder = a.mod(b);
          if (remainder.isNegative() && !remainder.isZero()) remainder = remainder.plus(b.abs());
          [a, b] = [b, remainder];
          [x, nextX] = [nextX, x.minus(quotient.times(nextX))];
          [y, nextY] = [nextY, y.minus(quotient.times(nextY))];
        }
        return wrap(
          a.isNegative() && !a.isZero() ? [a.neg(), x.neg(), y.neg()] : [a, a.isZero() ? 0 : x, y]
        );
      },
    });
  }
);
