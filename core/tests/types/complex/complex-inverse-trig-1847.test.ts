/**
 * #1847: the inverse sine and cosine families of the native `Complex` are finite and accurate
 * from 1e-308 to 1e308 in both parts.
 *
 * Reference: `helpers/complex-reference.ts` evaluates the closed forms of the real and imaginary
 * parts (Hull et al.'s `A` and `B`, DLMF 4.23.21–22) in binary arbitrary precision from the exact
 * input, at `448 + 2·(|e_x| + |e_y|)` bits (see `precisionFor`); `complex-reference-1847.test.ts`
 * checks that this precision is enough. The code under test is Hull, Fairgrieve and Tang (1997) in
 * the catrig.c form, a different evaluation of the same function.
 *
 * Error bound: 3 ulps in each part (measured maximum 2.2 ulps, at asin(0.3 ± 0.75i)).
 */
import { describe, expect, it } from 'vitest';
import { Complex } from '../../../src/types/complex/complex.js';
import { toNumber, ulpError } from '../../helpers/bigfloat.js';
import {
  fromParts,
  precisionFor,
  refAcos,
  refAcosh,
  refAsin,
  refAsinh,
  type RefComplex,
} from '../../helpers/complex-reference.js';
import { sweep } from '../../helpers/complex-sweep.js';

const BOUND = 3;

describe('Complex asin, acos, asinh, acosh: sweep against a high-precision reference (#1847)', () => {
  it.each([
    ['asin', (z: Complex) => z.asin(), refAsin],
    ['acos', (z: Complex) => z.acos(), refAcos],
    ['asinh', (z: Complex) => z.asinh(), refAsinh],
    ['acosh', (z: Complex) => z.acosh(), refAcosh],
  ] as const)('%s is finite and within 3 ulps from 1e-308 to 1e308', (_name, method, ref) => {
    const r = sweep(method, ref);
    expect(r.nonFinite).toEqual([]);
    expect(r.count).toBe(1764);
    expect(r.worst, r.worstAt).toBeLessThanOrEqual(BOUND);
  });
});

/** The reference value of `f` at x + iy, rounded once to double. */
function exact(
  f: (z: RefComplex, precision: number) => RefComplex,
  x: number,
  y: number
): [number, number] {
  const z = fromParts(x, y);
  const r = f(z, precisionFor(z));
  return [toNumber(r.re), toNumber(r.im)];
}

/** The larger error of the two parts of `got` against the reference of `f` at x + iy, in ulps. */
function ulps(
  got: Complex,
  f: (z: RefComplex, precision: number) => RefComplex,
  x: number,
  y: number
): number {
  const z = fromParts(x, y);
  const r = f(z, precisionFor(z));
  return Math.max(ulpError(got.re, r.re), ulpError(got.im, r.im));
}

describe('the four defects of #1847', () => {
  // Expected values: the reference, rounded once (asin 1e300 = π/2 ± i·691.4686750787736…).
  it('asin(1e300) is finite: π/2 + 691.47…i on the upper side, π/2 − 691.47…i below', () => {
    // Before: NaN − ∞i.
    const above = new Complex(1e300, 0).asin();
    expect(ulps(above, refAsin, 1e300, 0)).toBeLessThanOrEqual(1);
    expect(above.im).toBeCloseTo(691.4686750787736, 12);
    const below = new Complex(1e300, -0).asin();
    expect(ulps(below, refAsin, 1e300, -0)).toBeLessThanOrEqual(1);
    expect(below.im).toBeCloseTo(-691.4686750787736, 12);
  });

  it('asin(1e10·i) is 23.718998…i', () => {
    // Before: NaN + ∞i.
    const r = new Complex(0, 1e10).asin();
    expect(Object.is(r.re, 0)).toBe(true);
    expect(ulps(r, refAsin, 0, 1e10)).toBeLessThanOrEqual(1);
    expect(exact(refAsin, 0, 1e10)[1]).toBeCloseTo(23.7189981105, 9);
    expect(r.im).toBeCloseTo(23.7189981105, 9);
  });

  it('asinh(−1e10) is −23.718998… and asinh(−1e300) is −691.47…', () => {
    // Before: −∞ and +∞.
    const a = new Complex(-1e10, 0).asinh();
    expect(ulps(a, refAsinh, -1e10, 0)).toBeLessThanOrEqual(1);
    expect(a.re).toBeCloseTo(-23.7189981105, 9);
    expect(Object.is(a.im, 0)).toBe(true);
    const b = new Complex(-1e300, 0).asinh();
    expect(ulps(b, refAsinh, -1e300, 0)).toBeLessThanOrEqual(1);
    expect(exact(refAsinh, -1e300, 0)[0]).toBeCloseTo(-691.4686750787737, 12);
    expect(Object.is(b.im, 0)).toBe(true);
  });
});

describe('branch cuts: the sign of a zero part selects the side (C99 Annex G)', () => {
  it('asin and acos on (1, ∞) and (−∞, −1)', () => {
    const acosh2 = Math.acosh(2);
    expect(new Complex(2, 0).asin().im).toBeCloseTo(acosh2, 15);
    expect(new Complex(2, -0).asin().im).toBeCloseTo(-acosh2, 15);
    expect(new Complex(-2, 0).asin().im).toBeCloseTo(acosh2, 15);
    expect(new Complex(-2, -0).asin().im).toBeCloseTo(-acosh2, 15);
    expect(new Complex(2, 0).acos().im).toBeCloseTo(-acosh2, 15);
    expect(new Complex(2, -0).acos().im).toBeCloseTo(acosh2, 15);
    expect(new Complex(-2, 0).acos().re).toBe(Math.PI);
    expect(new Complex(-2, -0).acos().im).toBeCloseTo(acosh2, 15);
  });

  it('asinh on the imaginary cuts and acosh on (−∞, 1)', () => {
    expect(new Complex(0, 2).asinh().re).toBeCloseTo(Math.acosh(2), 15);
    expect(new Complex(-0, 2).asinh().re).toBeCloseTo(-Math.acosh(2), 15);
    expect(new Complex(-2, 0).acosh().im).toBe(Math.PI);
    expect(new Complex(-2, -0).acosh().im).toBe(-Math.PI);
    expect(new Complex(0.5, 0).acosh().im).toBeCloseTo(Math.acos(0.5), 15);
    expect(new Complex(0.5, -0).acosh().im).toBeCloseTo(-Math.acos(0.5), 15);
  });
});

describe('exact special points', () => {
  it('0, ±1 and ±i', () => {
    const asin0 = new Complex(0, 0).asin();
    expect(Object.is(asin0.re, 0) && Object.is(asin0.im, 0)).toBe(true);
    const asinNeg0 = new Complex(-0, -0).asin();
    expect(Object.is(asinNeg0.re, -0) && Object.is(asinNeg0.im, -0)).toBe(true);
    expect(new Complex(1, 0).asin().re).toBe(Math.PI / 2);
    expect(new Complex(1, 0).asin().im).toBe(0);
    expect(new Complex(-1, 0).asin().re).toBe(-Math.PI / 2);
    const acos1 = new Complex(1, 0).acos();
    expect(Object.is(acos1.re, 0) && Object.is(acos1.im, -0)).toBe(true);
    expect(new Complex(-1, 0).acos().re).toBe(Math.PI);
    const acosh1 = new Complex(1, 0).acosh();
    expect(Object.is(acosh1.re, 0) && Object.is(acosh1.im, 0)).toBe(true);
    expect(new Complex(0, 1).asinh().im).toBe(Math.PI / 2);
    expect(new Complex(0, 1).asinh().re).toBe(0);
    expect(new Complex(0, -1).asinh().im).toBe(-Math.PI / 2);
    expect(new Complex(0, 1).asin().im).toBeCloseTo(Math.asinh(1), 15);
  });

  it('infinities and NaN (C99 G.6.1.1, G.6.2.1, G.6.2.2)', () => {
    const inf = Infinity;
    expect(new Complex(inf, 1).asinh()).toMatchObject({ re: inf, im: 0 });
    expect(new Complex(1, inf).asinh()).toMatchObject({ re: inf, im: Math.PI / 2 });
    expect(new Complex(inf, inf).asinh()).toMatchObject({ re: inf, im: Math.PI / 4 });
    expect(new Complex(-inf, 1).acos()).toMatchObject({ re: Math.PI, im: -inf });
    expect(new Complex(inf, 1).acos()).toMatchObject({ re: 0, im: -inf });
    expect(new Complex(1, inf).acos()).toMatchObject({ re: Math.PI / 2, im: -inf });
    expect(new Complex(inf, 1).asin()).toMatchObject({ re: Math.PI / 2, im: inf });
    expect(new Complex(-inf, 1).acosh()).toMatchObject({ re: inf, im: Math.PI });
    const nan = new Complex(NaN, 1).asin();
    expect(Number.isNaN(nan.re) && Number.isNaN(nan.im)).toBe(true);
    const acos0nan = new Complex(0, NaN).acos();
    expect(acos0nan.re).toBe(Math.PI / 2);
    expect(Number.isNaN(acos0nan.im)).toBe(true);
  });
});
