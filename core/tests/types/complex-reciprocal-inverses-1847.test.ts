/**
 * #1847 follow-up: the inverse functions defined through 1/z — `acsc`, `asec`, `acot`, `acsch`,
 * `asech`, `acoth` — and `inverse` itself.
 *
 * `inverse` is `(c − di)/(c² + d²)` with an exact denominator and a correction; its parts are
 * within 1 ulp of the exact 1/z (measured 0.995; Smith's method and the plain formula reach 1.9).
 * Each
 * composite is then `g(1/z)` for the kernel `g`, and is measured against `g` evaluated in high
 * precision at the same rounded 1/z: within 3 ulps (the bound of the kernels). Near the branch
 * points (z = ±1, and ±i for `acot`) `g` is ill-conditioned, so the rounding of 1/z itself can move
 * a small part of `g(1/z)` far from the exact composite there; that is not measured here.
 *
 * Where 1/z overflows (|z| < 2^-1000) the composites take an asymptotic form; those points are
 * measured against the exact composite `g(1/z)` (1/z exact in the reference).
 */
import { describe, expect, it } from 'vitest';
import { Complex } from '../../src/types/complex.js';
import { toNumber, ulpError } from '../helpers/bigfloat.js';
import {
  fromParts,
  precisionFor,
  refAcos,
  refAcosh,
  refAsin,
  refAsinh,
  refAtan,
  refAtanh,
  refInverse,
  type RefComplex,
} from '../helpers/complex-reference.js';
import { MAGNITUDES, sweep } from '../helpers/complex-sweep.js';

type Ref = (z: RefComplex, precision: number) => RefComplex;

const COMPOSITES: [string, (z: Complex) => Complex, Ref][] = [
  ['acsc', (z) => z.acsc(), refAsin],
  ['asec', (z) => z.asec(), refAcos],
  ['acot', (z) => z.acot(), refAtan],
  ['acsch', (z) => z.acsch(), refAsinh],
  ['asech', (z) => z.asech(), refAcosh],
  ['acoth', (z) => z.acoth(), refAtanh],
];

/** Magnitudes for which 1/z is finite. */
const FINITE_RECIPROCAL = MAGNITUDES.filter((m) => m === 0 || m >= 1e-300);

describe('Complex.inverse', () => {
  it('is within 1 ulp of the exact 1/z from 1e-300 to 1.7e308', () => {
    const r = sweep(
      (z) => z.inverse(),
      (z, p) => refInverse(z, p),
      (x, y) => x === 0 && y === 0,
      FINITE_RECIPROCAL,
      FINITE_RECIPROCAL
    );
    expect(r.nonFinite).toEqual([]);
    expect(r.worst, r.worstAt).toBeLessThanOrEqual(1);
  });

  it('is within 1 ulp on random operands (parts within 2^±30 and 2^±200 of each other)', () => {
    let seed = 1847;
    const rnd = (): number => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const v = (span: number): number =>
      (rnd() < 0.5 ? -1 : 1) * (1 + rnd()) * 2 ** Math.round((rnd() - 0.5) * span);
    let worst = 0;
    for (let i = 0; i < 6000; i++) {
      const c = v(60);
      const d = i % 5 === 0 ? v(400) : v(60);
      const got = new Complex(c, d).inverse();
      const ref = refInverse(fromParts(c, d), 256);
      worst = Math.max(worst, ulpError(got.re, ref.re), ulpError(got.im, ref.im));
    }
    expect(worst).toBeLessThanOrEqual(1);
  });

  it('keeps the IEEE sign of a zero part: 1/(x ± 0i) = 1/x ∓ 0i', () => {
    expect(Object.is(new Complex(2, 0).inverse().im, -0)).toBe(true);
    expect(Object.is(new Complex(2, -0).inverse().im, 0)).toBe(true);
    expect(Object.is(new Complex(-0, 2).inverse().re, -0)).toBe(true);
    expect(new Complex(0, 0).inverse()).toMatchObject({ re: Infinity, im: Infinity });
    expect(new Complex(1e-310, 0).inverse().re).toBe(1 / 1e-310);
  });
});

describe('composites g(1/z) against g at the same 1/z, in high precision', () => {
  it.each(COMPOSITES)('%s is within 3 ulps of g(1/z)', (name, method, g) => {
    let worst = 0;
    let worstAt = '';
    for (const mx of FINITE_RECIPROCAL) {
      for (const my of FINITE_RECIPROCAL) {
        for (const sx of [1, -1]) {
          for (const sy of [1, -1]) {
            const x = sx * mx;
            const y = sy * my;
            if (x === 0 && y === 0) continue;
            if (name === 'acot' && (y === 0 || (x === 0 && Math.abs(y) === 1))) continue;
            const w = new Complex(x, y).inverse();
            if (!Number.isFinite(w.re) || !Number.isFinite(w.im)) continue;
            if (name === 'acoth' && w.im === 0 && Math.abs(w.re) === 1) continue;
            const wz = fromParts(w.re, w.im);
            const ref = g(wz, precisionFor(wz));
            const got = method(new Complex(x, y));
            const e = Math.max(ulpError(got.re, ref.re), ulpError(got.im, ref.im));
            if (e > worst) {
              worst = e;
              worstAt = `${name}(${x}, ${y}) -> (${got.re}, ${got.im})`;
            }
          }
        }
      }
    }
    expect(worst, worstAt).toBeLessThanOrEqual(3);
  });
});

describe('composites where 1/z overflows (|z| < 2^-1000)', () => {
  /** g(1/z) with 1/z exact. */
  function exactComposite(g: Ref, x: number, y: number): RefComplex {
    const z = fromParts(x, y);
    const w = refInverse(z, precisionFor(z) + 64);
    return g(w, precisionFor(w));
  }

  it.each(COMPOSITES)('%s is finite and within 3 ulps of the exact g(1/z)', (name, method, g) => {
    for (const [x, y] of [
      [5e-324, 0],
      [-1e-320, 0],
      [1e-310, 1e-310],
      [-1e-315, 3e-320],
      [0, 1e-320],
      [-0, -5e-324],
    ]) {
      // acot keeps real arguments in [0, π] (atan2(1, x)), not atan(1/x).
      if (name === 'acot' && y === 0) continue;
      const got = method(new Complex(x, y));
      const ref = exactComposite(g, x, y);
      const label = `(${x}, ${y}) -> (${got.re}, ${got.im}) want (${toNumber(ref.re)}, ${toNumber(ref.im)})`;
      expect(Number.isFinite(got.re) && Number.isFinite(got.im), label).toBe(true);
      expect(
        Math.max(ulpError(got.re, ref.re), ulpError(got.im, ref.im)),
        label
      ).toBeLessThanOrEqual(3);
    }
  });

  it('asech(−3 + 0i) is the limit from the upper half-plane, −1.9106…i (C99 sign of zero)', () => {
    // On the cut (−∞, 0]: 1/(−3 + 0i) = −1/3 − 0i, and acosh(−1/3 − 0i) = −i·acos(−1/3).
    const onCut = new Complex(-3, 0).asech();
    const above = new Complex(-3, 1e-300).asech();
    const ref = exactComposite(refAcosh, -3, 1e-300);
    expect(Math.max(ulpError(above.re, ref.re), ulpError(above.im, ref.im))).toBeLessThanOrEqual(3);
    expect(onCut.im).toBe(above.im);
    expect(onCut.im).toBeCloseTo(-Math.acos(-1 / 3), 15);
    // The lower edge, −3 − 0i, gives the conjugate.
    expect(new Complex(-3, -0).asech().im).toBeCloseTo(Math.acos(-1 / 3), 15);
  });

  it('acsc(1e-320) is π/2 − 737.52…i (before: π/2 − ∞i)', () => {
    const r = new Complex(1e-320, 0).acsc();
    expect(r.re).toBe(Math.PI / 2);
    expect(r.im).toBeCloseTo(-737.52, 2);
  });
});
