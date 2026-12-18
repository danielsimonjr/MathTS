/**
 * Checks of the high-precision reference behind the Complex accuracy tests (#1847, #1852):
 * `helpers/bigfloat.ts` against the correctly rounded constants of the platform and against
 * identities at high precision, and `helpers/complex-reference.ts` for stability (the value at the
 * chosen precision agrees with the value at 192 more bits, so the working precision absorbs every
 * cancellation in the formulas).
 */
import { describe, expect, it } from 'vitest';
import {
  add,
  bitLength,
  div,
  exp,
  fromNumber,
  ln,
  mul,
  pi,
  sinCos,
  sqrt,
  sub,
  toNumber,
  top,
  ulpError,
} from '../../helpers/bigfloat.js';
import {
  fromParts,
  referenceIsStable,
  refAsin,
  refAtanh,
  refExp,
  refLog,
  refSqrt,
} from '../../helpers/complex-reference.js';
import { MAGNITUDES } from '../../helpers/complex-sweep.js';

const P = 400;

describe('bigfloat', () => {
  it('converts doubles exactly and rounds back to the same double', () => {
    for (const x of [
      0,
      5e-324,
      -1e-310,
      2.2250738585072014e-308,
      0.1,
      1 / 3,
      Math.PI,
      1e300,
      1.7976931348623157e308,
    ]) {
      expect(toNumber(fromNumber(x))).toBe(x);
    }
  });

  it('rounds to nearest, ties to even, with gradual underflow and overflow', () => {
    const one = fromNumber(1);
    const ulpHalf = fromNumber(2 ** -53);
    expect(toNumber(add(one, ulpHalf, P))).toBe(1); // tie: to even
    expect(toNumber(add(one, fromNumber(2 ** -53 + 2 ** -80), P))).toBe(1 + 2 ** -52);
    expect(toNumber({ m: 3n, e: -1076 })).toBe(5e-324); // 0.75 of the smallest subnormal
    expect(toNumber({ m: 1n, e: -1075 })).toBe(0); // half of it: a tie, to even (zero)
    expect(toNumber(mul(fromNumber(1e300), fromNumber(1e300), P))).toBe(Infinity);
  });

  it('gives the correctly rounded π, ln 2, √2, e, ln 10', () => {
    expect(toNumber(pi(P))).toBe(Math.PI);
    expect(toNumber(ln(fromNumber(2), P))).toBe(Math.LN2);
    expect(toNumber(ln(fromNumber(10), P))).toBe(Math.LN10);
    expect(toNumber(sqrt(fromNumber(2), P))).toBe(Math.SQRT2);
    expect(toNumber(exp(fromNumber(1), P))).toBe(Math.E);
  });

  it('satisfies exp(ln x) = x and sin² + cos² = 1 to 2^-380', () => {
    for (const x of [1e-300, 0.75, 3, 1e8, 1e300]) {
      const back = exp(ln(fromNumber(x), P + 64), P);
      const d = sub(back, fromNumber(x), P);
      expect(d.m === 0n || top(d) - top(fromNumber(x)) < -380).toBe(true);
    }
    for (const x of [1e-300, 0.5, 3, 1e8, 1e300]) {
      const { sin, cos } = sinCos(fromNumber(x), P);
      const d = sub(add(mul(sin, sin, P), mul(cos, cos, P), P), fromNumber(1), P);
      expect(d.m === 0n || top(d) < -380).toBe(true);
    }
  });

  it('agrees with the platform within 1 ulp for sin, cos, sqrt of doubles', () => {
    for (const x of [1e-8, 0.5, 2, 100, 1e8, 1e300]) {
      const { sin, cos } = sinCos(fromNumber(x), P);
      expect(ulpError(Math.sin(x), sin)).toBeLessThan(1);
      expect(ulpError(Math.cos(x), cos)).toBeLessThan(1);
      expect(ulpError(Math.sqrt(x), sqrt(fromNumber(x), P))).toBeLessThanOrEqual(0.5);
    }
  });

  it('divides with P correct bits', () => {
    const q = div(fromNumber(1), fromNumber(3), P);
    expect(bitLength(q.m)).toBe(P);
    expect(toNumber(q)).toBe(1 / 3);
  });
});

describe('the complex reference is stable at its working precision', () => {
  // Every third magnitude: the values from 5e-324 to 1.7e308, near 1, and the crossovers.
  const mags = MAGNITUDES.filter((_, i) => i % 3 === 0 || MAGNITUDES[i] === 1);

  it.each([
    ['asin', refAsin],
    ['atanh', refAtanh],
    ['log', refLog],
    ['sqrt', refSqrt],
  ] as const)('%s', (name, f) => {
    for (const mx of mags) {
      for (const my of mags) {
        for (const [sx, sy] of [
          [1, 1],
          [-1, -1],
        ]) {
          const x = sx * mx;
          const y = sy * my;
          if (name === 'atanh' && y === 0 && Math.abs(x) === 1) continue;
          if (name === 'log' && x === 0 && y === 0) continue;
          expect(referenceIsStable(f, fromParts(x, y)), `${name}(${x}, ${y})`).toBe(true);
        }
      }
    }
  });

  it('exp', () => {
    for (const x of [-700, -1, 1e-300, 0.5, 709.5, 800]) {
      for (const y of [0, 5e-324, 1, Math.PI, 1e300]) {
        expect(referenceIsStable(refExp, fromParts(x, y)), `exp(${x}, ${y})`).toBe(true);
      }
    }
  });
});
