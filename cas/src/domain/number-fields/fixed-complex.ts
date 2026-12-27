/**
 * Polynomials and Newton steps in fixed-point bigint arithmetic, used to tell the roots of an exact
 * polynomial apart. A value is `(re + i*im) / 2^bits`, where `bits` is passed next to it.
 *
 * @packageDocumentation
 */

import type { Fraction } from '@danielsimonjr/mathts-core';
import {
  type FixedCx,
  fixedDiv,
  fixedMul,
  fixedSize,
  magnitudeBits,
} from '../../../../functions/src/special/extended-precision/fixed-point.js';

/** A fraction as a fixed-point number. */
export function fractionToFixed(f: Fraction, bits: number): bigint {
  return (f.numerator << BigInt(bits)) / f.denominator;
}

/** Move a value from one number of fraction bits to another one. */
export function rescaleFixed(z: FixedCx, from: number, to: number): FixedCx {
  if (to >= from) {
    const s = BigInt(to - from);
    return { re: z.re << s, im: z.im << s };
  }
  const s = BigInt(from - to);
  return { re: z.re >> s, im: z.im >> s };
}

/** The value of a polynomial with coefficients `c` (lowest degree first), and its derivative. */
export function fixedPolynomial(
  c: readonly FixedCx[],
  z: FixedCx,
  bits: number
): { value: FixedCx; slope: FixedCx } {
  let value: FixedCx = { re: 0n, im: 0n };
  let slope: FixedCx = { re: 0n, im: 0n };
  for (let i = c.length - 1; i >= 0; i--) {
    const s = fixedMul(slope, z, bits);
    slope = { re: s.re + value.re, im: s.im + value.im };
    const v = fixedMul(value, z, bits);
    value = { re: v.re + c[i].re, im: v.im + c[i].im };
  }
  return { value, slope };
}

/**
 * Improve a simple root by Newton steps.
 *
 * @param coefficients - The polynomial coefficients at a number of fraction bits
 * @param start - An approximation with `startBits` fraction bits, close enough for Newton
 * @param bits - The wanted number of correct fraction bits
 * @param real - Keep the root on the real axis
 */
export function newtonFixed(
  coefficients: (bits: number) => readonly FixedCx[],
  start: FixedCx,
  startBits: number,
  bits: number,
  real: boolean
): FixedCx {
  const probe = coefficients(16);
  const sizeOfRoot = Math.max(0, magnitudeBits(fixedSize(start)) - startBits);
  const guard =
    40 +
    Math.max(...probe.map((c) => Math.max(0, magnitudeBits(fixedSize(c)) - 16))) +
    sizeOfRoot * (probe.length - 1);
  const work = bits + guard;
  const c = coefficients(work);
  let z = rescaleFixed(start, startBits, work);
  if (real) z = { re: z.re, im: 0n };
  for (let step = 0; step < 100; step++) {
    const { value, slope } = fixedPolynomial(c, z, work);
    const d = fixedDiv(value, slope, work);
    if (d === undefined) break;
    z = { re: z.re - d.re, im: real ? 0n : z.im - d.im };
    if (magnitudeBits(fixedSize(d)) <= guard - 8) break;
  }
  return rescaleFixed(z, work, bits);
}
