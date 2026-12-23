/**
 * Complex fixed-point numbers on `BigInt`, for the few evaluations in which a double loses its
 * digits to cancellation.
 *
 * A value `v` is the integer `v * 2^bits`, rounded down. {@link convergedValue} raises `bits` until
 * two runs agree, so a caller needs no error bound of its own.
 *
 * @packageDocumentation
 */

import type { Cx } from '@danielsimonjr/mathts-core/special';

/** A complex number in fixed point: each part is the value times `2^bits`. */
export interface FixedCx {
  re: bigint;
  im: bigint;
}

const DOUBLE_BITS = new DataView(new ArrayBuffer(8));

/** `x * 2^bits` rounded down, exact when no bit of `x` lies below `2^-bits`. */
export function toFixedPoint(x: number, bits: number): bigint {
  if (Number.isInteger(x) && Math.abs(x) < 2 ** 53) return BigInt(x) << BigInt(bits);
  DOUBLE_BITS.setFloat64(0, x);
  const word = DOUBLE_BITS.getBigUint64(0);
  const biased = Number((word >> 52n) & 0x7ffn);
  const fraction = word & 0xfffffffffffffn;
  const mantissa = biased === 0 ? fraction : fraction | 0x10000000000000n;
  const shift = Math.max(biased, 1) - 1075 + bits;
  const size = shift >= 0 ? mantissa << BigInt(shift) : mantissa >> BigInt(-shift);
  return x < 0 ? -size : size;
}

/** Number of bits of `|v|`. */
export function magnitudeBits(v: bigint): number {
  const digits = (v < 0n ? -v : v).toString(16);
  return v === 0n ? 0 : digits.length * 4 - Math.clz32(parseInt(digits[0], 16)) + 28;
}

/** The double nearest to `v / 2^bits` (within one unit in the last place). */
export function fromFixed(v: bigint, bits: number): number {
  const excess = magnitudeBits(v) - 64;
  if (excess <= 0) return scaleByPowerOfTwo(Number(v), -bits);
  return scaleByPowerOfTwo(Number(v >> BigInt(excess)), excess - bits);
}

/** `x * 2^k` without an intermediate overflow or underflow. */
function scaleByPowerOfTwo(x: number, k: number): number {
  let value = x;
  let left = k;
  while (left > 1000 && Number.isFinite(value)) {
    value *= 2 ** 1000;
    left -= 1000;
  }
  // The last step goes below the normal range at once, so the value is rounded a single time.
  while (left < -1000 && Math.abs(value) > 2 ** 20 && value !== 0) {
    value *= 2 ** -900;
    left += 900;
  }
  if (left < -1074)
    return left < -1200 ? (value < 0 ? -0 : 0) : value * 2 ** -600 * 2 ** (left + 600);
  return left > 1000 ? value : value * 2 ** left;
}

/** A complex double in fixed point. */
export function toFixedCx(z: Cx, bits: number): FixedCx {
  return { re: toFixedPoint(z.re, bits), im: z.im === 0 ? 0n : toFixedPoint(z.im, bits) };
}

/** `x + y`. */
export function fixedAdd(x: FixedCx, y: FixedCx): FixedCx {
  return { re: x.re + y.re, im: x.im + y.im };
}

/** `x - y`. */
export function fixedSub(x: FixedCx, y: FixedCx): FixedCx {
  return { re: x.re - y.re, im: x.im - y.im };
}

/** `x + n` for an integer `n`. */
export function fixedAddInt(x: FixedCx, n: number, bits: number): FixedCx {
  return { re: x.re + (BigInt(n) << BigInt(bits)), im: x.im };
}

/** `v / 2^shift` rounded towards zero, so that a decreasing term of a sum reaches zero. */
function shrink(v: bigint, shift: bigint): bigint {
  return v < 0n ? -(-v >> shift) : v >> shift;
}

/** `x * y`. */
export function fixedMul(x: FixedCx, y: FixedCx, bits: number): FixedCx {
  const shift = BigInt(bits);
  if (x.im === 0n && y.im === 0n) return { re: shrink(x.re * y.re, shift), im: 0n };
  return {
    re: shrink(x.re * y.re - x.im * y.im, shift),
    im: shrink(x.re * y.im + x.im * y.re, shift),
  };
}

/** `x * n` for an integer `n`. */
export function fixedScale(x: FixedCx, n: bigint): FixedCx {
  return { re: x.re * n, im: x.im * n };
}

/** `x / y`, or `undefined` when `y` is zero at this precision. */
export function fixedDiv(x: FixedCx, y: FixedCx, bits: number): FixedCx | undefined {
  const shift = BigInt(bits);
  if (y.im === 0n) {
    if (y.re === 0n) return undefined;
    return { re: (x.re << shift) / y.re, im: x.im === 0n ? 0n : (x.im << shift) / y.re };
  }
  const size = y.re * y.re + y.im * y.im;
  return {
    re: ((x.re * y.re + x.im * y.im) << shift) / size,
    im: ((x.im * y.re - x.re * y.im) << shift) / size,
  };
}

/** The larger of `|re|` and `|im|`. */
export function fixedSize(x: FixedCx): bigint {
  const re = x.re < 0n ? -x.re : x.re;
  const im = x.im < 0n ? -x.im : x.im;
  return re > im ? re : im;
}

const FIRST_BITS = 128;
const MAX_BITS = 4096;

/**
 * The value of `evaluate(bits)` at a precision where a run with twice the bits agrees to 58 bits.
 *
 * @param evaluate - The computation for a number of fraction bits; `undefined` asks for more bits
 * @returns The value, or `NaN + NaN i` when no two runs agree up to 4096 bits
 */
export function convergedValue(evaluate: (bits: number) => FixedCx | undefined): Cx {
  let previous: FixedCx | undefined;
  for (let bits = FIRST_BITS; bits <= MAX_BITS; bits *= 2) {
    const value = evaluate(bits);
    if (value && previous) {
      const half = BigInt(bits / 2);
      const change = fixedSub(value, { re: previous.re << half, im: previous.im << half });
      const size = fixedSize(value);
      if (fixedSize(change) <= size >> 58n && size > 0n) {
        return { re: fromFixed(value.re, bits), im: fromFixed(value.im, bits) };
      }
      // A value that is zero to half of the largest precision is zero.
      if (bits === MAX_BITS && magnitudeBits(size) < bits / 2) return { re: 0, im: 0 };
    }
    previous = value;
  }
  return { re: NaN, im: NaN };
}
