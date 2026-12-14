/**
 * #1847 follow-up: `exp`, `sin`, `cos`, `sinh`, `cosh` and their reciprocals of the native
 * `Complex`, against a high-precision reference (see `helpers/complex-reference.ts`).
 *
 * The hyperbolic part of the argument runs up to 800 (past the overflow of `Math.cosh` at 710.5),
 * the trigonometric part up to 1e300; all four quadrants and both signs of zero.
 *
 * Error bounds (each part, in ulps): exp, sin, cos, sinh, cosh 2 (measured 1.5); sec, csc, sech,
 * csch 5 (measured 4.4: the reciprocal of a 1.5-ulp value, rounded again).
 * Where the exact value overflows, the result is the same infinity.
 */
import { describe, expect, it } from 'vitest';
import { Complex } from '../../../src/types/complex/complex.js';
import {
  refCos,
  refCosh,
  refExp,
  refInverse,
  refSin,
  refSinh,
  type RefComplex,
} from '../../helpers/complex-reference.js';
import { sweep, ulpsAt } from '../../helpers/complex-sweep.js';

type Ref = (z: RefComplex, precision: number) => RefComplex;

/** Magnitudes of the hyperbolic part (the overflow and asymptotic crossovers included). */
const H = [0, 5e-324, 1e-300, 1e-20, 1e-3, 0.5, 1, 3, 20, 21, 100, 709.5, 710, 720, 745, 800];
/** Magnitudes of the trigonometric part (zeros of sin and cos near π/2 and π included). */
const T = [0, 5e-324, 1e-300, 1e-20, 1e-3, 0.5, 1, Math.PI / 2, 3, Math.PI, 100, 1e8, 1e20, 1e300];

const reciprocal =
  (f: Ref): Ref =>
  (z, p) =>
    refInverse(f(z, p), p);

/** f(z) is zero exactly here, so 1/f has a pole: skip. */
const poleOfReciprocal = (x: number, y: number): boolean => x === 0 && y === 0;

describe('exp, sinh, cosh (hyperbolic part real)', () => {
  it.each([
    ['exp', (z: Complex) => z.exp(), refExp, 2],
    ['sinh', (z: Complex) => z.sinh(), refSinh, 2],
    ['cosh', (z: Complex) => z.cosh(), refCosh, 2],
  ] as const)('%s', (_name, method, ref, bound) => {
    const r = sweep(method, ref, undefined, H, T);
    expect(r.nonFinite).toEqual([]);
    expect(r.worst, r.worstAt).toBeLessThanOrEqual(bound);
  });

  it.each([
    ['sech', (z: Complex) => z.sech(), reciprocal(refCosh)],
    ['csch', (z: Complex) => z.csch(), reciprocal(refSinh)],
  ] as const)('%s', (name, method, ref) => {
    const r = sweep(method, ref, name === 'csch' ? poleOfReciprocal : undefined, H, T);
    expect(r.nonFinite).toEqual([]);
    expect(r.worst, r.worstAt).toBeLessThanOrEqual(5);
  });
});

describe('sin, cos (trigonometric part real)', () => {
  it.each([
    ['sin', (z: Complex) => z.sin(), refSin, 2],
    ['cos', (z: Complex) => z.cos(), refCos, 2],
  ] as const)('%s', (_name, method, ref, bound) => {
    const r = sweep(method, ref, undefined, T, H);
    expect(r.nonFinite).toEqual([]);
    expect(r.worst, r.worstAt).toBeLessThanOrEqual(bound);
  });

  it.each([
    ['sec', (z: Complex) => z.sec(), reciprocal(refCos)],
    ['csc', (z: Complex) => z.csc(), reciprocal(refSin)],
  ] as const)('%s', (name, method, ref) => {
    const r = sweep(method, ref, name === 'csc' ? poleOfReciprocal : undefined, T, H);
    expect(r.nonFinite).toEqual([]);
    expect(r.worst, r.worstAt).toBeLessThanOrEqual(5);
  });
});

describe('defects found by the sweep (before → after)', () => {
  it('cosh(1000 + 0i) is ∞ + 0i (before: ∞ + NaN i)', () => {
    const r = new Complex(1000, 0).cosh();
    expect(r.re).toBe(Infinity);
    expect(Object.is(r.im, 0)).toBe(true);
  });

  it('sin(1e-300 + 710i) is finite (before: ∞ + ∞i)', () => {
    const r = new Complex(1e-300, 710).sin();
    expect(ulpsAt(r, refSin, 1e-300, 710)).toBeLessThanOrEqual(2);
  });

  it('exp(709.5 + 5e-324i) keeps its tiny imaginary part (before: 2^-50, off by a third)', () => {
    expect(ulpsAt(new Complex(709.5, 5e-324).exp(), refExp, 709.5, 5e-324)).toBeLessThanOrEqual(2);
  });

  it('sec(1 + 720i) is a subnormal, not 0 (before: 0 − 0i)', () => {
    const r = new Complex(1, 720).sec();
    expect(r.re).not.toBe(0);
    expect(ulpsAt(r, reciprocal(refCos), 1, 720)).toBeLessThanOrEqual(5);
  });
});
