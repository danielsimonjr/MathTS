import { type Fraction } from '@danielsimonjr/mathts-core';
import { integerOfFraction, refuseLike } from '../../combinatorics/integers.js';

/** The value of a number, a bigint or a Fraction, for a number row that rejects it. */
function valueOfExact(value: number | bigint | Fraction): number {
  return typeof value === 'number'
    ? value
    : Number(typeof value === 'bigint' ? value : value.valueOf());
}

/**
 * The count n of a rising or falling factorial with an exact base x: a non-negative integer.
 * @throws the error of the number row for any other count
 */
export function exactCount(
  fn: string,
  numberRow: (x: number, n: number) => number,
  x: bigint | Fraction,
  n: bigint | Fraction
): bigint {
  const count = typeof n === 'bigint' ? n : integerOfFraction(n);
  if (count !== undefined && count >= 0n) return count;
  return refuseLike(fn, (v) => numberRow(valueOfExact(x), v), valueOfExact(n));
}

/**
 * The integer of an exact argument of a two-argument function, or the error of its number row.
 * @throws the error of the number row for a non-integer Fraction
 */
export function exactIntegerPair(
  fn: string,
  numberRow: (a: number, b: number) => unknown,
  a: bigint | Fraction,
  b: bigint | Fraction
): [bigint, bigint] {
  const x = typeof a === 'bigint' ? a : integerOfFraction(a);
  const y = typeof b === 'bigint' ? b : integerOfFraction(b);
  if (x !== undefined && y !== undefined) return [x, y];
  return refuseLike(fn, (v) => numberRow(valueOfExact(a), v), valueOfExact(b));
}
