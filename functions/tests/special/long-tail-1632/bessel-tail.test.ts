/**
 * Derived Bessel functions (#1632): Scorer functions (rows 9-12), spherical Hankel functions (25,
 * 26), the Weber function (39), Wright's generalized Bessel function (59), zeros of Y_n and Y_n'
 * (61-65) and the derivatives of Y_v (67).
 *
 * Reference: mpmath 1.3.0 at 40 digits (`scorergi`, `scorerhi`, `webere`, `hankel1`, `hankel2`,
 * `bessely`), checked against SciPy 1.18.1 by the generator for the scipy.special rows.
 */
import { describe, it, expect } from 'vitest';
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  BesselYZero,
  ScorerGi,
  ScorerGiPrime,
  ScorerHi,
  ScorerHiPrime,
  SphericalHankelH1,
  SphericalHankelH2,
  WeberE,
  airyBi,
  besselI,
  besselY,
  wrightBessel,
  y0Zeros,
  y1Zeros,
  y1pZeros,
  ynZeros,
  ynpZeros,
  yvp,
} from '../../../src/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';
import { decode, errorOf, failures, loadReference, type RefRow, type RefValue } from './oracle.js';

type ZeroRow = { args: [number, boolean]; zeros: RefValue; values: RefValue };
const {
  y0Zeros: y0,
  y1Zeros: y1,
  y1pZeros: y1p,
  ...ref
} = loadReference<Record<string, RefRow[]> & Record<'y0Zeros' | 'y1Zeros' | 'y1pZeros', ZeroRow[]>>(
  'bessel'
);

describe('Bessel tail against the reference (#1632)', () => {
  it.each([
    // The Scorer functions have zeros; the floor keeps the error relative to a size of 1e-3.
    ['ScorerGi', ScorerGi, 1e-13, 1e-3],
    ['ScorerGiPrime', ScorerGiPrime, 1e-12, 1e-3],
    ['ScorerHi', ScorerHi, 1e-12, 1e-3],
    ['ScorerHiPrime', ScorerHiPrime, 1e-12, 1e-3],
    ['WeberE', WeberE, 1e-13, 0],
    ['SphericalHankelH1', SphericalHankelH1, 1e-13, 0],
    ['SphericalHankelH2', SphericalHankelH2, 1e-13, 0],
    ['yvp', yvp, 1e-13, 0],
    ['ynZeros', ynZeros, 1e-14, 0],
    ['ynpZeros', ynpZeros, 1e-14, 0],
    // 1.9e-13 at x = 5000, where the value is exp(141): the logarithm of a term has that error.
    ['wrightBessel', wrightBessel, 1e-12, 0],
  ])('%s', (name, fn, tolerance, floor) => {
    expect(failures(fn, ref[name], tolerance, floor)).toEqual([]);
  });

  it.each([
    ['y0Zeros', y0Zeros, y0],
    ['y1Zeros', y1Zeros, y1],
    ['y1pZeros', y1pZeros, y1p],
  ] as const)('%s', (_name, fn, rows) => {
    expect(rows.map((r) => r.args[1])).toEqual([false, true]);
    for (const { args, zeros, values } of rows) {
      const got = invokeRuntime(fn, args[0], { complex: args[1] }) as {
        zeros: unknown[];
        values: unknown[];
      };
      expect(errorOf(got.zeros, decode(zeros))).toBeLessThan(1e-13);
      expect(errorOf(got.values, decode(values))).toBeLessThan(1e-13);
    }
    expect(fn(2)).toEqual(invokeRuntime(fn, 2, { complex: false }));
  });
});

describe('Scorer functions (#1632)', () => {
  it('Gi + Hi = Bi, and real and complex arguments agree', () => {
    for (const x of [-30, -8, -2.5, -0.1, 0, 0.7, 4, 9]) {
      const bi = airyBi(x) as number;
      const size = Math.abs(ScorerGi(x)) + Math.abs(ScorerHi(x));
      expect(Math.abs(ScorerGi(x) + ScorerHi(x) - bi) / size).toBeLessThan(1e-12);
      const z = ScorerHi(new Complex(x, 0));
      expect(isComplex(z)).toBe(true);
      expect([z.re, z.im]).toEqual([ScorerHi(x), 0]);
    }
  });

  it('is continuous across the sector boundary arg z = 2 pi / 3 and conjugate symmetric', () => {
    for (const f of [ScorerGi, ScorerGiPrime, ScorerHi, ScorerHiPrime]) {
      for (const r of [0.5, 3, 12]) {
        const at = (angle: number): Complex =>
          f(new Complex(r * Math.cos(angle), r * Math.sin(angle)));
        const edge = (2 * Math.PI) / 3;
        expect(errorOf(at(edge + 1e-14), at(edge - 1e-14))).toBeLessThan(1e-11);
        const up = at(1);
        const down = at(-1);
        expect([down.re, down.im]).toEqual([up.re, -up.im]);
      }
    }
  });

  it('asymptotic size, limits and wrong types', () => {
    // Gi(x) ~ 1/(pi x), Hi(-x) ~ 1/(pi x), with relative corrections 2/x^3.
    expect(ScorerGi(1000) * Math.PI * 1000).toBeCloseTo(1 + 2e-9, 12);
    expect(ScorerHi(-1000) * Math.PI * 1000).toBeCloseTo(1 - 2e-9, 12);
    expect([ScorerGi(Infinity), ScorerHi(-Infinity), ScorerHi(Infinity)]).toEqual([0, 0, Infinity]);
    expect(ScorerGiPrime(-Infinity)).toBeNaN();
    for (const f of [ScorerGi, ScorerGiPrime, ScorerHi, ScorerHiPrime]) {
      expect(f(NaN)).toBeNaN();
      expect(f(new Complex(NaN, 1)).re).toBeNaN();
      expect(() => invokeRuntime(f, '1')).toThrow(TypeError);
      expect(() => invokeRuntime(f, [1])).toThrow(TypeError);
    }
  });
});

describe('WeberE (#1632)', () => {
  it('has its closed form at z = 0 and rejects bad arguments', () => {
    // E_v(0) = (1 - cos(pi v)) / (pi v).
    for (const v of [0.3, 1, 2.5]) {
      expect(WeberE(v, 0)).toBeCloseTo((1 - Math.cos(Math.PI * v)) / (Math.PI * v), 14);
    }
    expect(WeberE(0, 0)).toBe(0);
    expect(WeberE(-1.2, 3)).toBeCloseTo(-WeberE(1.2, -3), 14);
    expect(WeberE(1, Infinity)).toBe(0);
    expect(WeberE(NaN, 1)).toBeNaN();
    expect(WeberE(1, new Complex(NaN, 0)).re).toBeNaN();
    expect(() => WeberE(1, 1e9)).toThrow(RangeError);
    expect(() => invokeRuntime(WeberE, '1', 1)).toThrow(TypeError);
    expect(() => invokeRuntime(WeberE, 1, null)).toThrow(TypeError);
  });
});

describe('spherical Hankel functions (#1632)', () => {
  it('order 0 is elementary; the kinds are conjugate for a real argument', () => {
    const h = SphericalHankelH1(0, 2);
    expect(h.re).toBeCloseTo(Math.sin(2) / 2, 15);
    expect(h.im).toBeCloseTo(-Math.cos(2) / 2, 15);
    for (const n of [0, 3, 40]) {
      const a = SphericalHankelH1(n, 5);
      const b = SphericalHankelH2(n, 5);
      expect([b.re, b.im]).toEqual([a.re, -a.im]);
    }
  });

  it('is continuous between real and complex arguments, also on the left', () => {
    for (const x of [4, -4]) {
      for (const n of [0, 3, 9]) {
        for (const f of [SphericalHankelH1, SphericalHankelH2]) {
          expect(errorOf(f(n, new Complex(x, 1e-13)), f(n, x))).toBeLessThan(1e-11);
        }
      }
    }
  });

  it("keeps the Wronskian h1 h2' - h1' h2 = -2i / z^2 off the axis", () => {
    const mul = (a: Complex, b: Complex): [number, number] => [
      a.re * b.re - a.im * b.im,
      a.re * b.im + a.im * b.re,
    ];
    for (const [n, z] of [
      [5, new Complex(3, 4)],
      [30, new Complex(12, -7)],
      [2, new Complex(-6, 1)],
    ] as const) {
      // f_n' = (n/z) f_n - f_{n+1}, so the Wronskian is h1_{n+1} h2_n - h1_n h2_{n+1}.
      const p = mul(SphericalHankelH1(n + 1, z), SphericalHankelH2(n, z));
      const q = mul(SphericalHankelH1(n, z), SphericalHankelH2(n + 1, z));
      const w = new Complex(p[0] - q[0], p[1] - q[1]);
      const z2 = new Complex(z.re ** 2 - z.im ** 2, 2 * z.re * z.im);
      const scale = z2.re ** 2 + z2.im ** 2;
      const want = new Complex((-2 * z2.im) / scale, (-2 * z2.re) / scale);
      const terms = Math.hypot(...p) / Math.hypot(want.re, want.im);
      expect(errorOf(w, want)).toBeLessThan(1e-13 * Math.max(1, terms));
    }
  });

  it('poles, NaN, overflow and wrong types', () => {
    for (const f of [SphericalHankelH1, SphericalHankelH2]) {
      expect(f(1, 0).im).not.toBe(0);
      expect(f(NaN, 1).re).toBeNaN();
      expect(f(1, NaN).re).toBeNaN();
      expect(f(2, Infinity)).toEqual(new Complex(0, 0));
      expect(Math.abs(f(400, new Complex(0.1, 0.01)).re)).toBe(Infinity);
      expect(() => invokeRuntime(f, '1', 1)).toThrow(TypeError);
      expect(() => invokeRuntime(f, 1, '1')).toThrow(TypeError);
      expect(() => f(1e8, new Complex(1, 1))).toThrow(RangeError);
    }
  });
});

describe('derivatives and zeros of Y (#1632)', () => {
  it('yvp: closed forms, broadcasting and domain', () => {
    expect(yvp(0, 1.3)).toBeCloseTo(-(besselY(1, 1.3) as number), 15);
    expect(yvp(2, 3, 0)).toBe(besselY(2, 3));
    expect(yvp(0, [1, 2])).toEqual([yvp(0, 1), yvp(0, 2)]);
    expect(yvp(1, new Float64Array([1]))).toEqual(new Float64Array([yvp(1, 1)]));
    // The one-sided limits at 0: Y -> -inf, Y' -> +inf, Y'' -> -inf.
    expect([yvp(1, 0, 0), yvp(1, 0, 1), yvp(1, 0, 2)]).toEqual([-Infinity, Infinity, -Infinity]);
    expect(yvp(0, -1)).toBeNaN();
    expect(yvp(NaN, 1)).toBeNaN();
    expect(yvp(NaN, new Complex(1, 1)).re).toBeNaN();
    expect(() => yvp(0, 1, -1)).toThrow(RangeError);
    expect(() => yvp(0, 1, 1.5)).toThrow(RangeError);
    expect(() => yvp(0, 1, 1e6)).toThrow(RangeError);
    expect(() => invokeRuntime(yvp, '0', 1)).toThrow(TypeError);
    expect(() => invokeRuntime(yvp, 0, '1')).toThrow(TypeError);
  });

  it('the zeros are ordered, interlace and agree with BesselYZero', () => {
    const y = ynZeros(5, 30);
    const d = ynpZeros(5, 30);
    y.forEach((v, i) => {
      expect(v).toBe(BesselYZero(5, i + 1));
      expect(d[i]).toBeGreaterThan(v);
      if (i > 0) expect(v).toBeGreaterThan(d[i - 1]);
    });
    // Y_0' = -Y_1.
    expect(errorOf(ynpZeros(0, 5), ynZeros(1, 5))).toBeLessThan(1e-15);
    // Distinct complex zeros, spaced by about pi.
    const { zeros } = y1pZeros(40, { complex: true });
    for (let i = 2; i < zeros.length; i++) {
      expect(zeros[i - 1].re - zeros[i].re).toBeGreaterThan(2.9);
      expect(zeros[i].im).toBeGreaterThan(0.5);
    }
  });

  it('rejects bad arguments', () => {
    for (const f of [y0Zeros, y1Zeros, y1pZeros]) {
      expect(() => f(0)).toThrow(RangeError);
      expect(() => f(1.5)).toThrow(RangeError);
      expect(() => f(1e9)).toThrow(RangeError);
      expect(() => invokeRuntime(f, '2')).toThrow(TypeError);
      expect(() => invokeRuntime(f, 2, null)).toThrow(TypeError);
      expect(() => invokeRuntime(f, 2, { complex: 1 })).toThrow(TypeError);
    }
    for (const f of [ynZeros, ynpZeros]) {
      expect(() => f(-1, 2)).toThrow(RangeError);
      expect(() => f(1.5, 2)).toThrow(RangeError);
      expect(() => f(1, 0)).toThrow(RangeError);
      expect(() => invokeRuntime(f, 1, '2')).toThrow(TypeError);
    }
  });
});

describe('wrightBessel (#1632)', () => {
  it('reduces to the modified Bessel function for a = 1', () => {
    // Phi(1, v + 1; x^2/4) = (2/x)^v I_v(x).
    for (const [v, x] of [
      [0, 3],
      [1.5, 2],
      [4, 20],
    ]) {
      const want = (2 / x) ** v * (besselI(v, x) as number);
      expect(errorOf(wrightBessel(1, v + 1, (x * x) / 4), want)).toBeLessThan(1e-12);
    }
  });

  it('domain, overflow, vectors and wrong types', () => {
    expect(wrightBessel(0.1, 1, 1e5)).toBe(Infinity);
    expect(wrightBessel(0, 0, 3)).toBe(0);
    expect(wrightBessel(1, 2, [0, 1])).toEqual([wrightBessel(1, 2, 0), wrightBessel(1, 2, 1)]);
    expect(wrightBessel(1, 1, 0)).toBeCloseTo(1, 14);
    expect(wrightBessel(1, 1, -1)).toBeNaN();
    expect(() => invokeRuntime(wrightBessel, 1, 1)).toThrow(TypeError);
    expect(() => invokeRuntime(wrightBessel, 1, 1, '1')).toThrow(TypeError);
  });
});
