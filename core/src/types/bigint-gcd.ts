/**
 * The greatest common divisor of two bigints, always non-negative.
 * @module @danielsimonjr/mathts-core/types/bigint-gcd
 */

const SAFE_GCD = 1n << 53n;

/** Euclid on bigints. When both values are exact doubles, the loop runs in floating point, which is exact there and faster. */
export function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  if (x === 0n) return y;
  if (y === 0n) return x;
  if (x === 1n || y === 1n) return 1n;
  if (x <= SAFE_GCD && y <= SAFE_GCD) {
    let p = Number(x);
    let q = Number(y);
    while (q !== 0) {
      const t = p % q;
      p = q;
      q = t;
    }
    return BigInt(p);
  }
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}
