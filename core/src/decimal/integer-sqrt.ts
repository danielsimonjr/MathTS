/**
 * The exact integer square root of a bigint. The native decimal engine
 * (`native-trig.ts`) uses it, and `@danielsimonjr/mathts-functions` re-exports it
 * unchanged from its number-theory domain.
 * @module @danielsimonjr/mathts-core/decimal/integer-sqrt
 */

/**
 * Floor of the square root of a non-negative bigint (Newton iteration). A finite number
 * is floored first, so the result is always a bigint.
 */
export function integerSqrt(value: bigint | number): bigint {
  let n: bigint;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new RangeError('integerSqrt: n must be finite');
    n = BigInt(Math.floor(value));
  } else {
    n = value;
  }
  if (n < 0n) throw new RangeError('integerSqrt requires a non-negative argument');
  if (n < 2n) return n;
  // Newton iteration from a power of two that is not below the root. The sequence
  // decreases until it reaches floor(sqrt(n)). A float estimate is wrong for a big
  // bigint, so the code does not use one.
  let x = 1n << BigInt((n.toString(2).length + 1) >> 1);
  for (;;) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}
