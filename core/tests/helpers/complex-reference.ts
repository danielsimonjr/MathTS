/**
 * High-precision reference values for the elementary functions of a complex double.
 *
 * Each reference evaluates a defining formula of the function in binary arbitrary precision
 * (`bigfloat.ts`), from the exact binary value of the input. The working precision is chosen per
 * input (see `precisionFor`) so that every cancellation the formula can suffer is absorbed. The
 * formulas are the closed forms of the real and imaginary parts (DLMF 4.23, 4.37; Kahan 1987 for
 * the branch cuts), not the floating-point algorithms of the code under test:
 *
 * - `asin(x + iy)`: with `R = |z + 1|`, `S = |z − 1|`, `A = (R + S)/2`,
 *   `Re = atan2(|x|, √(A² − x²))` (that is `asin(|x|/A)`), `Im = ln(A + √(A² − 1))`, each with the
 *   sign of the matching input part (DLMF 4.23.21–22).
 * - `acos = π/2 − asin`, `asinh(z) = −i·asin(iz)`, `acosh(z) = ±i·acos(z)` with `Re ≥ 0` (C99).
 * - `atanh(x + iy)`: `Re = ¼·ln(((1 + x)² + y²)/((1 − x)² + y²))`,
 *   `Im = ½·atan2(2y, (1 − x)(1 + x) − y²)`; `atan(z) = swap(atanh(swap(z)))`.
 * - `sqrt`, `log`, `exp`, `sin`, `cos`, `sinh`, `cosh` from the real-part formulas.
 * - division: the exact quotient `((ac + bd) + i(bc − ad))/(c² + d²)` (the numerators and the
 *   denominator are exact BigInt products), rounded only by the final division.
 *
 * The sign of zero of an input part matters only on a branch cut; it is carried in `reNeg`/`imNeg`
 * and decides the side, as the C99 Annex G conventions do.
 *
 * @packageDocumentation
 */

import {
  type BigFloat,
  ZERO,
  add,
  atan2,
  bitLength,
  cmp,
  div,
  exp,
  fromNumber,
  ln,
  mul,
  neg,
  pi,
  scale,
  sign,
  sinCos,
  sqrt,
  sub,
  top,
} from './bigfloat.js';

/** A complex reference input or result. The flags give the sign of a part that is zero. */
export interface RefComplex {
  re: BigFloat;
  im: BigFloat;
  reNeg: boolean;
  imNeg: boolean;
}

/** Precision for exact intermediate sums and products of input parts (exact up to ~2·2200 bits). */
const EXACT = 20000;
const ONE = fromNumber(1);

function isNeg(x: number): boolean {
  return x < 0 || Object.is(x, -0);
}

export function fromParts(x: number, y: number): RefComplex {
  return { re: fromNumber(x), im: fromNumber(y), reNeg: isNeg(x), imNeg: isNeg(y) };
}

function partNeg(v: BigFloat, zeroNeg: boolean): boolean {
  return v.m === 0n ? zeroNeg : v.m < 0n;
}

function absBF(v: BigFloat): BigFloat {
  return v.m < 0n ? neg(v) : v;
}

function withSign(v: BigFloat, negative: boolean): BigFloat {
  const a = absBF(v);
  return negative ? neg(a) : a;
}

/**
 * The working precision for an input: 448 bits plus twice the binary exponents of both parts. A
 * cancellation in the formulas above (`A − 1`, `A − |x|`, `|z| − |x|`, `e^x − e^−x`, a ratio near
 * 1 inside `ln`) removes at most about `2·(|e_x| + |e_y|)` leading bits, because the exact
 * quantity is bounded below by a fixed power of the parts (for example `A − 1 ≥ y²/8` near the
 * segment [−1, 1], and `A − |x| ≥ y²/(8|x|)` near the cut). `referenceIsStable` re-evaluates at
 * 192 more bits and the sweep tests assert that the two agree.
 */
export function precisionFor(z: RefComplex, extra = 0): number {
  const ex = z.re.m === 0n ? 0 : Math.abs(top(z.re));
  const ey = z.im.m === 0n ? 0 : Math.abs(top(z.im));
  return 448 + 2 * (ex + ey) + extra;
}

/** Hull et al. A and the derived real and imaginary magnitudes of asin. */
export function refAsin(z: RefComplex, P: number): RefComplex {
  const ax = absBF(z.re);
  const ay = absBF(z.im);
  const ay2 = mul(ay, ay, EXACT);
  const xp1 = add(ax, ONE, EXACT);
  const xm1 = sub(ax, ONE, EXACT);
  const R = sqrt(add(mul(xp1, xp1, EXACT), ay2, EXACT), P);
  const S = sqrt(add(mul(xm1, xm1, EXACT), ay2, EXACT), P);
  const A = scale(add(R, S, P), -1);
  let a2mx2 = sub(mul(A, A, P), mul(ax, ax, EXACT), P);
  if (sign(a2mx2) < 0) a2mx2 = ZERO;
  let a2m1 = sub(mul(A, A, P), ONE, P);
  if (sign(a2m1) < 0) a2m1 = ZERO;
  const re = atan2(ax, sqrt(a2mx2, P), P);
  const im = ln(add(A, sqrt(a2m1, P), P), P);
  return { re: withSign(re, z.reNeg), im: withSign(im, z.imNeg), reNeg: z.reNeg, imNeg: z.imNeg };
}

export function refAcos(z: RefComplex, P: number): RefComplex {
  const s = refAsin(z, P);
  // C99: cacos(z) = π/2 − casin(z).
  return { re: sub(scale(pi(P), -1), s.re, P), im: neg(s.im), reNeg: false, imNeg: !s.imNeg };
}

/** −i·asin(iz): asinh(x + iy) = (Im w, −Re w) with w = asin(−y + ix). */
export function refAsinh(z: RefComplex, P: number): RefComplex {
  const w = refAsin({ re: neg(z.im), im: z.re, reNeg: !z.imNeg, imNeg: z.reNeg }, P);
  return { re: w.im, im: neg(w.re), reNeg: w.imNeg, imNeg: !w.reNeg };
}

/** C99: cacosh(z) = (|Im cacos z|, copysign(Re cacos z, Im z)). */
export function refAcosh(z: RefComplex, P: number): RefComplex {
  const w = refAcos(z, P);
  return { re: absBF(w.im), im: withSign(w.re, z.imNeg), reNeg: false, imNeg: z.imNeg };
}

/** atanh by Kahan's real-part formulas (finite away from the poles ±1). */
export function refAtanh(z: RefComplex, P: number): RefComplex {
  const x = z.re;
  const y = z.im;
  const y2 = mul(y, y, EXACT);
  const xp1 = add(ONE, x, EXACT);
  const xm1 = sub(ONE, x, EXACT);
  const num = add(mul(xp1, xp1, EXACT), y2, EXACT);
  const den = add(mul(xm1, xm1, EXACT), y2, EXACT);
  const re = scale(ln(div(num, den, P), P), -2);
  const realPart = sub(mul(xp1, xm1, EXACT), y2, EXACT);
  const im = scale(atan2(scale(y, 1), realPart, P, z.imNeg ? -1 : 1), -1);
  return {
    re: partNegFix(re, z.reNeg),
    im,
    reNeg: z.reNeg,
    imNeg: partNeg(im, z.imNeg),
  };
}

function partNegFix(v: BigFloat, zeroNeg: boolean): BigFloat {
  return v.m === 0n ? ZERO : withSign(v, partNeg(v, zeroNeg));
}

/** atan(z) = swap(atanh(swap(z))), swap(x + iy) = y + ix. */
export function refAtan(z: RefComplex, P: number): RefComplex {
  const w = refAtanh({ re: z.im, im: z.re, reNeg: z.imNeg, imNeg: z.reNeg }, P);
  return { re: w.im, im: w.re, reNeg: w.imNeg, imNeg: w.reNeg };
}

export function refSqrt(z: RefComplex, P: number): RefComplex {
  const x = z.re;
  const y = z.im;
  const r = sqrt(add(mul(x, x, EXACT), mul(y, y, EXACT), EXACT), P);
  if (!partNeg(x, z.reNeg) || x.m === 0n) {
    const t = sqrt(scale(add(r, absBF(x), P), -1), P);
    if (t.m === 0n) return { re: ZERO, im: ZERO, reNeg: false, imNeg: z.imNeg };
    return { re: t, im: div(y, scale(t, 1), P), reNeg: false, imNeg: z.imNeg };
  }
  const t = sqrt(scale(add(r, absBF(x), P), -1), P);
  return {
    re: div(absBF(y), scale(t, 1), P),
    im: withSign(t, z.imNeg),
    reNeg: false,
    imNeg: z.imNeg,
  };
}

export function refLog(z: RefComplex, P: number): RefComplex {
  const x = z.re;
  const y = z.im;
  const re = scale(ln(add(mul(x, x, EXACT), mul(y, y, EXACT), EXACT), P), -1);
  const im = atan2(y, x, P, z.imNeg ? -1 : 1);
  return { re, im, reNeg: false, imNeg: z.imNeg };
}

export function refExp(z: RefComplex, P: number): RefComplex {
  const ex = exp(z.re, P);
  const sc = sinCos(z.im, P);
  return { re: mul(ex, sc.cos, P), im: mul(ex, sc.sin, P), reNeg: false, imNeg: z.imNeg };
}

function sinhCosh(x: BigFloat, P: number): { sinh: BigFloat; cosh: BigFloat } {
  const e = exp(x, P);
  const ei = div(ONE, e, P);
  return { sinh: scale(sub(e, ei, P), -1), cosh: scale(add(e, ei, P), -1) };
}

export function refSinh(z: RefComplex, P: number): RefComplex {
  const h = sinhCosh(z.re, P);
  const t = sinCos(z.im, P);
  return { re: mul(h.sinh, t.cos, P), im: mul(h.cosh, t.sin, P), reNeg: z.reNeg, imNeg: z.imNeg };
}

export function refCosh(z: RefComplex, P: number): RefComplex {
  const h = sinhCosh(z.re, P);
  const t = sinCos(z.im, P);
  return { re: mul(h.cosh, t.cos, P), im: mul(h.sinh, t.sin, P), reNeg: false, imNeg: false };
}

export function refSin(z: RefComplex, P: number): RefComplex {
  const t = sinCos(z.re, P);
  const h = sinhCosh(z.im, P);
  return { re: mul(t.sin, h.cosh, P), im: mul(t.cos, h.sinh, P), reNeg: z.reNeg, imNeg: z.imNeg };
}

export function refCos(z: RefComplex, P: number): RefComplex {
  const t = sinCos(z.re, P);
  const h = sinhCosh(z.im, P);
  return {
    re: mul(t.cos, h.cosh, P),
    im: neg(mul(t.sin, h.sinh, P)),
    reNeg: false,
    imNeg: false,
  };
}

/** The exact quotient (a + bi)/(c + di), each part rounded once at precision P. */
export function refDivide(num: RefComplex, den: RefComplex, P = 256): RefComplex {
  const a = num.re;
  const b = num.im;
  const c = den.re;
  const d = den.im;
  const q = add(mul(c, c, EXACT), mul(d, d, EXACT), EXACT);
  const re = div(add(mul(a, c, EXACT), mul(b, d, EXACT), EXACT), q, P);
  const im = div(sub(mul(b, c, EXACT), mul(a, d, EXACT), EXACT), q, P);
  return { re, im, reNeg: false, imNeg: false };
}

/** 1/z, exact up to precision P, with the IEEE signs of zero parts: 1/(x ± 0i) = 1/x ∓ 0i. */
export function refInverse(z: RefComplex, P: number): RefComplex {
  const w = refDivide(fromParts(1, 0), z, P);
  return {
    re: w.re,
    im: w.im,
    reNeg: w.re.m === 0n ? z.reNeg : w.re.m < 0n,
    imNeg: w.im.m === 0n ? !z.imNeg : w.im.m < 0n,
  };
}

/** True when the reference at precision P and at P + 192 agree to 2^-(P/2) relative or better. */
export function referenceIsStable(
  f: (z: RefComplex, P: number) => RefComplex,
  z: RefComplex
): boolean {
  const P = precisionFor(z);
  const lo = f(z, P);
  const hi = f(z, P + 192);
  return close(lo.re, hi.re) && close(lo.im, hi.im);
}

function close(a: BigFloat, b: BigFloat): boolean {
  if (b.m === 0n) return a.m === 0n || top(a) < -1200;
  const d = sub(a, b, Math.max(bitLength(a.m), bitLength(b.m)) + 64);
  if (d.m === 0n) return true;
  // 2^-120 relative, or below the smallest subnormal.
  return top(d) - top(b) < -120 || top(d) < -1200 || cmp(d, ZERO) === 0;
}
