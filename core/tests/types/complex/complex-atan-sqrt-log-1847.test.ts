/**
 * #1847 follow-up: `atan`, `atanh`, `sqrt` and `log` of the native `Complex` against a
 * high-precision reference (see `helpers/complex-reference.ts`), over magnitudes from the smallest
 * subnormal to 1.7e308 in both parts, all four quadrants and both signs of zero.
 *
 * Error bounds (each part, in ulps of the correctly rounded value):
 * - atan, atanh: 2 (measured maximum 1.26, at atanh(1.5e-8 ± 3i));
 * - sqrt: 2 (measured maximum 1.39);
 * - log: 1.5 (measured maximum 1.0, near |z| = 1).
 */
import { describe, expect, it } from 'vitest';
import { Complex } from '../../../src/types/complex/complex.js';
import { refAtan, refAtanh, refLog, refSqrt } from '../../helpers/complex-reference.js';
import { sweep, ulpsAt } from '../../helpers/complex-sweep.js';

describe('Complex atan, atanh, sqrt, log: sweep against a high-precision reference', () => {
  it('atan is within 2 ulps (poles ±i excluded)', () => {
    const r = sweep(
      (z) => z.atan(),
      refAtan,
      (x, y) => x === 0 && Math.abs(y) === 1
    );
    expect(r.nonFinite).toEqual([]);
    expect(r.worst, r.worstAt).toBeLessThanOrEqual(2);
  });

  it('atanh is within 2 ulps (poles ±1 excluded)', () => {
    const r = sweep(
      (z) => z.atanh(),
      refAtanh,
      (x, y) => y === 0 && Math.abs(x) === 1
    );
    expect(r.nonFinite).toEqual([]);
    expect(r.worst, r.worstAt).toBeLessThanOrEqual(2);
  });

  it('sqrt is within 2 ulps, with no overflow at 1.7e308 and no lost bits below 1e-308', () => {
    const r = sweep((z) => z.sqrt(), refSqrt);
    expect(r.nonFinite).toEqual([]);
    expect(r.worst, r.worstAt).toBeLessThanOrEqual(2);
  });

  it('log is within 1.5 ulps, also for ln|z| near 0 (|z| near 1)', () => {
    const r = sweep(
      (z) => z.log(),
      refLog,
      (x, y) => x === 0 && y === 0
    );
    expect(r.nonFinite).toEqual([]);
    expect(r.worst, r.worstAt).toBeLessThanOrEqual(1.5);
  });
});

describe('defects found by the sweep (before → after)', () => {
  it('atan(1e-300 + i) is finite: π/4 + 172.9…i (before: π/4 + ∞i)', () => {
    const r = new Complex(1e-300, 1).atan();
    expect(Number.isFinite(r.im)).toBe(true);
    expect(ulpsAt(r, refAtan, 1e-300, 1)).toBeLessThanOrEqual(2);
  });

  it('atanh(1e8 i) has the real part 0, atanh(1e-8 + 1e8 i) the real part 1e-24', () => {
    // Before: 1.1102230246251563e-16 for both (about 2e307 ulps off for the first).
    const a = new Complex(0, 1e8).atanh();
    expect(a.re).toBe(0);
    expect(ulpsAt(a, refAtanh, 0, 1e8)).toBeLessThanOrEqual(2);
    expect(ulpsAt(new Complex(1e-8, 1e8).atanh(), refAtanh, 1e-8, 1e8)).toBeLessThanOrEqual(2);
  });

  it('log(1e-8 + i) has the real part 5e-17 (before: 0)', () => {
    const r = new Complex(1e-8, 1).log();
    expect(r.re).not.toBe(0);
    expect(ulpsAt(r, refLog, 1e-8, 1)).toBeLessThanOrEqual(1.5);
  });

  it('sqrt(1.7e308 + 1.7e308i) is finite (before: Infinity)', () => {
    const r = new Complex(1.7e308, 1.7e308).sqrt();
    expect(ulpsAt(r, refSqrt, 1.7e308, 1.7e308)).toBeLessThanOrEqual(2);
  });
});

describe('branch cuts and special values', () => {
  it('the sign of a zero part selects the side', () => {
    expect(new Complex(0, 2).atan().re).toBe(Math.PI / 2);
    expect(new Complex(-0, 2).atan().re).toBe(-Math.PI / 2);
    expect(new Complex(2, 0).atanh().im).toBe(Math.PI / 2);
    expect(new Complex(2, -0).atanh().im).toBe(-Math.PI / 2);
    expect(new Complex(-2, 0).atanh().im).toBe(Math.PI / 2);
    expect(new Complex(-4, 0).sqrt()).toMatchObject({ re: 0, im: 2 });
    expect(new Complex(-4, -0).sqrt()).toMatchObject({ re: 0, im: -2 });
    expect(new Complex(-1, 0).log().im).toBe(Math.PI);
    expect(new Complex(-1, -0).log().im).toBe(-Math.PI);
  });

  it('poles, zeros and infinities (C99 G.6)', () => {
    expect(new Complex(1, 0).atanh()).toMatchObject({ re: Infinity, im: 0 });
    expect(new Complex(-1, -0).atanh()).toMatchObject({ re: -Infinity, im: -0 });
    expect(new Complex(0, 1).atan()).toMatchObject({ re: 0, im: Infinity });
    expect(new Complex(Infinity, -0).atanh()).toMatchObject({ re: 0, im: -Math.PI / 2 });
    expect(new Complex(1, Infinity).atanh()).toMatchObject({ re: 0, im: Math.PI / 2 });
    expect(new Complex(1, Infinity).sqrt()).toMatchObject({ re: Infinity, im: Infinity });
    expect(new Complex(-Infinity, 1).sqrt()).toMatchObject({ re: 0, im: Infinity });
    const sqrtNeg0 = new Complex(-0, 0).sqrt();
    expect(Object.is(sqrtNeg0.re, 0) && Object.is(sqrtNeg0.im, 0)).toBe(true);
    expect(new Complex(Infinity, NaN).log().re).toBe(Infinity);
    expect(new Complex(0, 0).log().re).toBe(-Infinity);
  });

  it('log10 and log2 of 0 + 0i are −∞ + 0i (C99 clog(+0 + i0) = −∞ + i0, scaled)', () => {
    // Before (functions' log10/log2 of a Complex): −∞ + NaN i, because the division of
    // log(0) = −∞ + 0i by ln 10 + 0i went through ∞·0 in the textbook formula.
    for (const z of [new Complex(0, 0).log10(), new Complex(0, 0).log2()]) {
      expect(z.re).toBe(-Infinity);
      expect(Object.is(z.im, 0)).toBe(true);
    }
    const viaDivide = new Complex(0, 0).log().divide(new Complex(Math.LN10, 0));
    expect(viaDivide.re).toBe(-Infinity);
    expect(Object.is(viaDivide.im, 0)).toBe(true);
  });
});
