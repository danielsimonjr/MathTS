/**
 * Scalar helpers and distribution functions (#1632, rows 18-21, 35-38, 69), and the rows that
 * other names already covered: Whittaker M and W (56, 57), the Wright omega function (60) and the
 * scaled Bessel function yve (66).
 *
 * Reference: SciPy 1.18.1, refined with mpmath 1.3.0 at 40 digits where the generator says so.
 */
import { describe, it, expect } from 'vitest';
import {
  besselYe,
  sindg,
  smirnov,
  smirnovi,
  softplus,
  stdtridf,
  tandg,
  tklmbda,
  voigtProfile,
  whittakerM,
  whittakerW,
  wrightOmega,
  zetac,
} from '../../../src/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';
import { failures, loadReference, type RefRow } from './oracle.js';

const ref = loadReference<Record<string, RefRow[]>>('scalars');
/** SciPy gives 0 with a "loss of precision" signal at infinity; these functions give NaN. */
const finite = (rows: RefRow[]): RefRow[] => rows.filter((r) => r.args[0] !== 'inf');

describe('scalar functions against the reference (#1632)', () => {
  it.each([
    ['sindg', sindg, finite(ref.sindg), 1e-14],
    ['tandg', tandg, finite(ref.tandg), 1e-14],
    ['softplus', softplus, ref.softplus, 1e-15],
    ['voigtProfile', voigtProfile, ref.voigtProfile, 1e-14],
    // 1.2e-13 at x = -170.5, where the value is 1e169 and the logarithm of Gamma sets the error.
    ['zetac', zetac, ref.zetac, 5e-13],
    ['smirnov', smirnov, ref.smirnov, 1e-13],
    ['smirnovi', smirnovi, ref.smirnovi, 1e-13],
    ['stdtridf', stdtridf, ref.stdtridf, 1e-11],
    ['tklmbda', tklmbda, ref.tklmbda, 1e-13],
    ['wrightOmega', wrightOmega, ref.wrightOmega, 1e-13],
    ['whittakerM', whittakerM, ref.whittakerM, 1e-13],
    ['whittakerW', whittakerW, ref.whittakerW, 1e-13],
    ['besselYe', besselYe, ref.yve, 1e-13],
  ])('%s', (_name, fn, rows, tolerance) => {
    expect(failures(fn as (...args: never[]) => unknown, rows, tolerance)).toEqual([]);
  });

  it('degrees are exact at the quadrant boundaries', () => {
    expect([0, 30, 90, 180, 270, 360, 1e6 * 180].map((x) => sindg(x))).toEqual([
      0, 0.5, 1, 0, -1, 0, 0,
    ]);
    expect([45, 90, 135, 180].map((x) => tandg(x))).toEqual([1, Infinity, -1, 0]);
    expect(sindg(Infinity)).toBeNaN();
    expect(tandg(-Infinity)).toBeNaN();
  });

  it('smirnovi inverts smirnov; the ends are exact', () => {
    for (const n of [1, 2, 25, 1000]) {
      // For n = 1 and 2 a tiny p puts d next to 1, where doubles cannot resolve 1 - d.
      for (const p of [n > 2 ? 1e-12 : 1e-3, 0.01, 0.5, 0.99]) {
        expect(Math.abs(smirnov(n, smirnovi(n, p)) / p - 1)).toBeLessThan(1e-11);
      }
    }
    expect(smirnov(4, 0)).toBe(1);
    expect(smirnov(4, 1)).toBe(0);
    // One sample: P(D >= d) = 1 - d.
    expect(smirnov(1, 0.25)).toBeCloseTo(0.75, 15);
    // Not a sample size.
    expect(smirnov(2.5, 0.3)).toBeNaN();
    expect(smirnov(0, 0.3)).toBeNaN();
    expect(smirnovi(3, -0.1)).toBeNaN();
    expect(() => smirnov(1e9, 0.5)).toThrow(RangeError);
    expect(() => smirnovi(1e7, 0.5)).toThrow(RangeError);
  });

  it('stdtridf: closed forms, symmetry and no solution', () => {
    // df = 1: P = 1/2 + atan(t)/pi. df = 2: P = 1/2 + t / (2 sqrt(2 + t^2)).
    expect(stdtridf(0.5 + Math.atan(3) / Math.PI, 3)).toBeCloseTo(1, 11);
    expect(stdtridf(0.5 - Math.atan(3) / Math.PI, -3)).toBeCloseTo(1, 11);
    expect(stdtridf(0.5 + 0.7 / (2 * Math.sqrt(2.49)), 0.7)).toBeCloseTo(2, 10);
    // P between 1/2 and Phi(t) only: SciPy returns an end of its search interval instead.
    expect(stdtridf(0.9, 1)).toBeNaN();
    expect(stdtridf(0.3, 1)).toBeNaN();
    expect(stdtridf(0.7, 0)).toBeNaN();
    expect(stdtridf(1, 2)).toBeNaN();
    expect(stdtridf(NaN, 2)).toBeNaN();
    // A tiny number of degrees of freedom: P - 1/2 is about df (ln(t^2/df) + 2 ln 2) / 4.
    const df = stdtridf(0.5 + 1e-6, 2);
    expect(((df / 4) * (Math.log(4 / df) + 2 * Math.LN2)) / 1e-6).toBeCloseTo(1, 5);
  });

  it('tklmbda: special shapes, support and symmetry', () => {
    // lambda = 1 is uniform on [-1, 1], lambda = 2 on [-1/2, 1/2], lambda = 0 is logistic.
    expect(tklmbda(0.3, 1)).toBeCloseTo(0.65, 15);
    expect(tklmbda(0.3, 2)).toBeCloseTo(0.8, 15);
    expect(tklmbda(2, 0)).toBeCloseTo(1 / (1 + Math.exp(-2)), 15);
    expect([tklmbda(-3, 1), tklmbda(3, 1), tklmbda(-1, 1), tklmbda(1, 1)]).toEqual([0, 1, 0, 1]);
    for (const [x, l] of [
      [0.7, 0.14],
      [3, -0.4],
    ]) {
      expect(tklmbda(x, l) + tklmbda(-x, l)).toBeCloseTo(1, 14);
    }
    expect(tklmbda(NaN, 1)).toBeNaN();
    expect(tklmbda(1, Infinity)).toBeNaN();
  });

  it('zetac keeps relative accuracy for large x and is continuous at the branch changes', () => {
    expect(zetac(60) / 2 ** -60).toBeCloseTo(1, 9);
    expect(zetac(1000)).toBe(2 ** -1000);
    for (const x of [-1, 0, 60]) {
      const jump = Math.abs(zetac(x + 1e-13) - zetac(x - 1e-13)) / Math.abs(zetac(x));
      expect(jump).toBeLessThan(1e-11);
    }
    expect(zetac(-2)).toBe(-1);
    expect(zetac(0)).toBeCloseTo(-1.5, 15);
  });

  it('voigtProfile: limits and domain', () => {
    expect(voigtProfile(0, 0, 0)).toBe(Infinity);
    expect(voigtProfile(1, 1, -1)).toBeNaN();
    expect(voigtProfile(1, -1, 1)).toBeNaN();
    // Far out the Lorentz tail gamma / (pi x^2) remains.
    expect((voigtProfile(1e200, 1, 2) * Math.PI) / 2).toBe(0);
    expect(voigtProfile(1e6, 1, 2) * 1e12 * Math.PI).toBeCloseTo(2, 9);
  });

  it('broadcasts flat vectors and rejects wrong types', () => {
    expect(softplus([0, -800])).toEqual([Math.LN2, 0]);
    expect(sindg(new Float64Array([30]))).toEqual(new Float64Array([0.5]));
    expect(tklmbda([-0.3, 0.3], [2, 1])).toEqual([tklmbda(-0.3, 2), tklmbda(0.3, 1)]);
    expect(zetac([])).toEqual([]);
    expect(() => tklmbda([1, 2], [1, 2, 3])).toThrow(RangeError);
    for (const f of [sindg, tandg, softplus, zetac]) {
      expect(() => invokeRuntime(f, '1')).toThrow(TypeError);
      expect(() => invokeRuntime(f)).toThrow(TypeError);
      expect(() => invokeRuntime(f, 1, 2)).toThrow(TypeError);
      expect(() => invokeRuntime(f, [1, '2'])).toThrow(TypeError);
      expect(() => invokeRuntime(f, 1n)).toThrow(TypeError);
    }
    for (const f of [smirnov, smirnovi, stdtridf, tklmbda, voigtProfile]) {
      expect(() => invokeRuntime(f, 1, null, 1)).toThrow(TypeError);
      expect(() => invokeRuntime(f, 1)).toThrow(TypeError);
    }
  });
});
