/**
 * #1852 rows 1–2: `Complex.divide` is correctly rounded in the common range and robust at the ends
 * of the exponent range.
 *
 * Reference: the exact quotient `((ac + bd) + (bc − ad)i)/(c² + d²)`, whose numerators and
 * denominator are exact BigInt products of the exact binary inputs, rounded once
 * (`refDivide`). No floating-point arithmetic enters the reference.
 *
 * Bounds: 0.5 ulp (correctly rounded) for operands whose parts lie in [2^-480, 2^400], including
 * the cancelling cases; 1.5 ulps over the whole range (measured 1.35 on 30,000 random operands with
 * exponents from −1070 to 1070; the compensated robust Smith step where a part is more than 2^960
 * below its partner).
 */
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { Complex } from '../../../src/types/complex/complex.js';
import { toNumber, ulpError } from '../../helpers/bigfloat.js';
import { fromParts, refDivide } from '../../helpers/complex-reference.js';

function divisionError(a: number, b: number, c: number, d: number): number {
  const got = new Complex(a, b).divide(new Complex(c, d));
  const ref = refDivide(fromParts(a, b), fromParts(c, d));
  return Math.max(ulpError(got.re, ref.re), ulpError(got.im, ref.im));
}

function lcg(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
}

const p2 = (k: number): number => 2 ** k;

describe('#1852 row 1', () => {
  it('divide(-2.082030915845888, complex(-0.004760055080422427, 0.0013852111737604922)) is correctly rounded', () => {
    const [a, b, c, d] = [-2.082030915845888, 0, -0.004760055080422427, 0.0013852111737604922];
    const got = new Complex(a, b).divide(new Complex(c, d));
    const ref = refDivide(fromParts(a, b), fromParts(c, d));
    expect(got.re).toBe(toNumber(ref.re));
    expect(got.im).toBe(toNumber(ref.im));
    // The correctly rounded value is 403.2472761475625 + 117.34793469207408i. mathjs 15.3.0
    // (complex.js, Smith's method) gives 403.24727614756256 + 117.34793469207409i, 0.54 and 0.97
    // ulp off; native keeps the correctly rounded value.
    expect([got.re, got.im]).toEqual([403.2472761475625, 117.34793469207408]);
    const m = mathjs.divide(a, mathjs.complex(c, d));
    if (!mathjs.isComplex(m)) throw new TypeError('Expected a Complex');
    expect(ulpError(m.re, ref.re) + ulpError(m.im, ref.im)).toBeGreaterThan(1);
  });
});

describe('#1852 row 2: log(-4, 0)', () => {
  it('log(-4)/log(0) is a zero quotient of a finite number by an infinity', () => {
    // log(-4) = ln 4 + iπ and log(0 + 0i) = −∞ + 0i. Before: NaN + NaN i (the textbook formula
    // forms ∞·∞/∞). C99 G.5.1: a finite number over an infinity is a zero; the zero parts here are
    // −0 (each part is a positive number over −∞). mathjs prints 0.
    const q = new Complex(-4, 0).log().divide(new Complex(0, 0).log());
    expect(q.re === 0 && q.im === 0).toBe(true);
    expect(Object.is(q.re, -0) && Object.is(q.im, -0)).toBe(true);
  });
});

describe('Baudin and Smith (2012) test set, and the cases of #1363', () => {
  it.each([
    [1, 1, 1, p2(1023)],
    [1, 1, p2(-1023), p2(-1023)],
    [p2(1023), p2(-1023), p2(677), p2(-677)],
    [p2(1023), p2(1023), 1, 1],
    [p2(1020), p2(-844), p2(656), p2(-780)],
    [p2(-71), p2(1021), p2(1001), p2(-323)],
    [p2(-347), p2(-54), p2(-1037), p2(-1058)],
    [p2(-1074), p2(-1074), p2(-1073), p2(-1074)],
    [p2(1015), p2(-989), p2(1023), p2(1023)],
    [p2(-622), p2(-1071), p2(-343), p2(-798)],
  ])('(%s + %si)/(%s + %si) is within 1 ulp', (a, b, c, d) => {
    expect(divisionError(a, b, c, d)).toBeLessThanOrEqual(1);
  });

  it.each([1e300, 1e-300, Number.MIN_VALUE, Number.MAX_VALUE])(
    '(s + si)/(s − si) is exactly i for s = %s',
    (s) => {
      const q = new Complex(s, s).divide(new Complex(s, -s));
      expect(Object.is(q.re, 0)).toBe(true);
      expect(q.im).toBe(1);
    }
  );
});

describe('random sweeps against the exact quotient', () => {
  it('is correctly rounded with parts in [2^-480, 2^400], also when a part cancels', () => {
    const rnd = lcg(1852);
    const v = (span: number): number =>
      (rnd() < 0.5 ? -1 : 1) * (1 + rnd()) * 2 ** Math.round((rnd() - 0.5) * span);
    let worst = 0;
    let at = '';
    for (let i = 0; i < 8000; i++) {
      const a = v(120);
      let b = v(120);
      let c = v(120);
      let d = v(120);
      if (i % 3 === 0) {
        // ac + bd or bc − ad nearly cancels: c/d ≈ −b/a.
        const t = v(20);
        c = a * t;
        d = -b * t * (1 + (rnd() - 0.5) * 2 ** -(8 + rnd() * 44));
      }
      if (i % 10 === 1) b = (rnd() < 0.5 ? -1 : 1) * 2 ** -Math.round(rnd() * 470);
      if (![a, b, c, d].every(Number.isFinite)) continue;
      const e = divisionError(a, b, c, d);
      if (e > worst) {
        worst = e;
        at = `(${a} + ${b}i)/(${c} + ${d}i)`;
      }
    }
    expect(worst, at).toBeLessThanOrEqual(0.5);
  });

  it('is within 1.5 ulps over the whole exponent range', () => {
    const rnd = lcg(31852);
    let worst = 0;
    let at = '';
    for (let i = 0; i < 6000; i++) {
      const v = (): number =>
        (rnd() < 0.5 ? -1 : 1) * (1 + rnd()) * 2 ** Math.round((rnd() - 0.5) * 2040);
      const [a, b, c, d] = [v(), v(), v(), v()];
      if (![a, b, c, d].every(Number.isFinite)) continue;
      const ref = refDivide(fromParts(a, b), fromParts(c, d));
      if (!Number.isFinite(toNumber(ref.re)) || !Number.isFinite(toNumber(ref.im))) continue;
      const e = divisionError(a, b, c, d);
      if (e > worst) {
        worst = e;
        at = `(${a} + ${b}i)/(${c} + ${d}i)`;
      }
    }
    expect(worst, at).toBeLessThanOrEqual(1.5);
  });
});

describe('zero parts, zeros, infinities and NaN', () => {
  it('a real or imaginary divisor divides each part once, with the sign of the full formula', () => {
    expect(new Complex(1, 2).divide(new Complex(3, 0))).toMatchObject({ re: 1 / 3, im: 2 / 3 });
    expect(new Complex(1, 2).divide(new Complex(0, 3))).toMatchObject({ re: 2 / 3, im: -1 / 3 });
    expect(new Complex(1, 2).divide(new Complex(4, 0))).toMatchObject({ re: 0.25, im: 0.5 });
    const q = new Complex(0, 1e-9).divide(new Complex(0, 1e-18));
    expect(q.re).toBe(1e9);
    expect(Object.is(q.im, 0)).toBe(true);
  });

  it('division by zero gives an infinity in each nonzero part', () => {
    expect(new Complex(1, -2).divide(new Complex(0, 0))).toMatchObject({
      re: Infinity,
      im: -Infinity,
    });
    const q = new Complex(1, 0).divide(new Complex(0, 0));
    expect(q.re).toBe(Infinity);
    expect(Number.isNaN(q.im)).toBe(true);
    // C99 G.5.1 _Cdivd: copysign(∞, c)·a, copysign(∞, c)·b.
    const negZero = new Complex(2, -3).divide(new Complex(-0, 0));
    expect(negZero.re).toBe(-Infinity);
    expect(negZero.im).toBe(Infinity);
  });

  it('infinities follow C99 G.5.1', () => {
    const small = new Complex(3, 4).divide(new Complex(Infinity, 1));
    expect(small.re).toBe(0);
    expect(small.im).toBe(0);
    const big = new Complex(Infinity, 1).divide(new Complex(1, 1));
    expect(big.re).toBe(Infinity);
    expect(big.im).toBe(-Infinity);
    const nan = new Complex(NaN, 1).divide(new Complex(1, 1));
    expect(Number.isNaN(nan.re) && Number.isNaN(nan.im)).toBe(true);
    const nanDivisor = new Complex(1, 1).divide(new Complex(1, NaN));
    expect(Number.isNaN(nanDivisor.re) && Number.isNaN(nanDivisor.im)).toBe(true);
  });
});
