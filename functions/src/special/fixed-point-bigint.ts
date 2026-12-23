/**
 * Fixed-point arithmetic on `bigint` for series whose terms cancel. A value `v` stands for `v · 2^-bits`.
 *
 * @packageDocumentation
 */

import type { Cx } from '@danielsimonjr/mathts-core/special';

const f64 = new Float64Array(1);
const u64 = new BigUint64Array(f64.buffer);

/** `x · 2^bits` rounded down to an integer; exact when `bits` covers the last bit of `x`. */
export function toFixedPoint(x: number, bits: number): bigint {
  f64[0] = Math.abs(x);
  const biased = Number(u64[0] >> 52n);
  const fraction = u64[0] & 0xfffffffffffffn;
  const mantissa = biased === 0 ? fraction : fraction | 0x10000000000000n;
  const shift = (biased === 0 ? 1 : biased) - 1075 + bits;
  const m = shift >= 0 ? mantissa << BigInt(shift) : mantissa >> BigInt(-shift);
  return x < 0 ? -m : m;
}

/** Bit length of `|v|`, rounded up to a multiple of 4. */
export function fixedPointBits(v: bigint): number {
  const a = v < 0n ? -v : v;
  return a === 0n ? 0 : a.toString(16).length * 4;
}

/** `v · 2^-bits` as a double. */
export function fromFixedPoint(v: bigint, bits: number): number {
  const extra = Math.max(0, fixedPointBits(v) - 64);
  const head = Number(v >> BigInt(extra));
  const e = extra - bits;
  const half = Math.trunc(e / 2);
  return head * 2 ** half * 2 ** (e - half);
}

/** A complex fixed-point value. */
export interface FixedCx {
  re: bigint;
  im: bigint;
}

/** `z` as a complex fixed-point value. */
export function toFixedCx(z: Cx, bits: number): FixedCx {
  return { re: toFixedPoint(z.re, bits), im: toFixedPoint(z.im, bits) };
}

/** Product of two values with `shift = BigInt(bits)`. */
export function fixedMul(a: FixedCx, b: FixedCx, shift: bigint): FixedCx {
  if (a.im === 0n && b.im === 0n) return { re: (a.re * b.re) >> shift, im: 0n };
  return {
    re: (a.re * b.re - a.im * b.im) >> shift,
    im: (a.re * b.im + a.im * b.re) >> shift,
  };
}

/** Quotient of two values with `shift = BigInt(bits)`; `b` must not be 0. */
export function fixedDiv(a: FixedCx, b: FixedCx, shift: bigint): FixedCx {
  if (a.im === 0n && b.im === 0n) return { re: (a.re << shift) / b.re, im: 0n };
  const d = b.re * b.re + b.im * b.im;
  return {
    re: ((a.re * b.re + a.im * b.im) << shift) / d,
    im: ((a.im * b.re - a.re * b.im) << shift) / d,
  };
}
