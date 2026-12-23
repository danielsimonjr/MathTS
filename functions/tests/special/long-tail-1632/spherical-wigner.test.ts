/**
 * Spherical Legendre functions, tables of spherical harmonics (#1632, rows 22-24) and Wigner's
 * D-function (row 58).
 *
 * Reference: SciPy 1.18.1; mpmath 1.3.0 for high degrees. WignerD has no available engine with
 * Wolfram's conventions: its reference is the matrix exponential of the angular momentum operator
 * J_y in mpmath, with the Wolfram phases applied.
 */
import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import {
  WignerD,
  sphHarmYAll,
  sphLegendreP,
  sphLegendrePAll,
  sphericalHarmonic,
} from '../../../src/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';
import { decode, errorOf, failures, loadReference, type RefRow, type RefValue } from './oracle.js';

type TableRow = RefRow & { gradient: RefValue; hessian: RefValue };
const { sphHarmYAll: harmonics, ...ref } = loadReference<
  Record<string, RefRow[]> & { sphHarmYAll: TableRow[] }
>('spherical');

describe('spherical Legendre functions (#1632)', () => {
  it('values and derivatives match SciPy', () => {
    expect(failures(sphLegendreP, ref.sphLegendreP, 1e-13, 1e-2)).toEqual([]);
    expect(failures(sphLegendrePAll, ref.sphLegendrePAll, 1e-13, 1e-2)).toEqual([]);
    expect(failures(sphLegendreP, ref.sphLegendrePHigh, 1e-12)).toEqual([]);
  });

  it('diffN selects the shape', () => {
    expect(sphLegendreP(3, 1, 0.5, 1)).toEqual(sphLegendreP(3, 1, 0.5, 2).slice(0, 2));
    expect(sphLegendreP(3, 1, 0.5)).toBe(sphLegendreP(3, 1, 0.5, 1)[0]);
    const tables = sphLegendrePAll(3, 2, 0.5, 1);
    expect(tables.length).toBe(2);
    expect(sphLegendrePAll(3, 2, 0.5)).toEqual(tables[0]);
    expect(tables[0][3].at(-2)).toBe(sphLegendreP(3, -2, 0.5));
  });

  it('a very high order does not underflow before the recurrence grows', () => {
    // sum over m of |P_n^m|^2 = (2n+1)/(4 pi) for every angle.
    const n = 1200;
    const row = sphLegendrePAll(n, n, 0.3)[n];
    const sum = row.reduce((s, v) => s + v * v, 0);
    expect(sum / ((2 * n + 1) / (4 * Math.PI))).toBeCloseTo(1, 11);
  });

  it('NaN, bad degrees and wrong types', () => {
    expect(sphLegendreP(2, 1, NaN)).toBeNaN();
    expect(sphLegendreP(2, 1, Infinity, 1)).toEqual([NaN, NaN]);
    expect(sphLegendrePAll(1, 0, NaN)[1][0]).toBeNaN();
    expect(sphLegendreP(2, 3, 0.4)).toBe(0);
    expect(() => sphLegendreP(-1, 0, 1)).toThrow(RangeError);
    expect(() => sphLegendreP(1.5, 0, 1)).toThrow(RangeError);
    expect(() => sphLegendrePAll(2, -1, 1)).toThrow(RangeError);
    expect(() => sphLegendrePAll(1e6, 1e6, 1)).toThrow(RangeError);
    expect(() => invokeRuntime(sphLegendreP, 1, 0, 1, 3)).toThrow(RangeError);
    expect(() => invokeRuntime(sphLegendreP, 1, 0, '1')).toThrow(TypeError);
    expect(() => invokeRuntime(sphLegendrePAll, '1', 0, 1)).toThrow(TypeError);
  });
});

describe('sphHarmYAll (#1632)', () => {
  it('values, gradient and Hessian match SciPy', () => {
    for (const row of harmonics) {
      const [n, m, theta, phi] = row.args as number[];
      const got = sphHarmYAll(n, m, theta, phi, 2);
      expect(errorOf(got.values, decode(row.value), 1e-2)).toBeLessThan(1e-13);
      expect(errorOf(got.gradient, decode(row.gradient), 1e-2)).toBeLessThan(1e-13);
      expect(errorOf(got.hessian, decode(row.hessian), 1e-2)).toBeLessThan(1e-13);
      expect(sphHarmYAll(n, m, theta, phi)).toEqual(got.values);
      const first = sphHarmYAll(n, m, theta, phi, 1);
      expect(first.gradient).toEqual(got.gradient);
      expect('hessian' in first).toBe(false);
    }
  });

  it('agrees with sphericalHarmonic', () => {
    const table = sphHarmYAll(6, 6, 1.1, 2.3);
    for (let l = 0; l <= 6; l++) {
      for (let k = -l; k <= l; k++) {
        expect(errorOf(table[l].at(k), sphericalHarmonic(l, k, 1.1, 2.3))).toBeLessThan(1e-12);
      }
    }
  });

  it('rejects bad arguments', () => {
    expect(() => sphHarmYAll(-1, 0, 1, 1)).toThrow(RangeError);
    expect(() => sphHarmYAll(2, 1.5, 1, 1)).toThrow(RangeError);
    expect(() => invokeRuntime(sphHarmYAll, 1, 1, 1, '1')).toThrow(TypeError);
    expect(() => invokeRuntime(sphHarmYAll, 1, 1, 1, 1, 3)).toThrow(RangeError);
    expect(sphHarmYAll(1, 0, NaN, 0)[1][0].re).toBeNaN();
  });
});

describe('WignerD (#1632)', () => {
  it('matches the matrix exponential of J_y', () => {
    const flat = (j: number, m1: number, m2: number, a: number, b: number, c: number): Complex =>
      WignerD([j, m1, m2], a, b, c);
    expect(failures(flat, ref.WignerD, 1e-12, 1e-3)).toEqual([]);
  });

  it('l, 0, m gives the spherical harmonics', () => {
    for (const [l, m] of [
      [1, 1],
      [2, -1],
      [5, 3],
    ]) {
      const y = sphericalHarmonic(l, m, 0.8, 0.5);
      const f = Math.sqrt((4 * Math.PI) / (2 * l + 1));
      const want = new Complex(f * y.re, f * y.im);
      expect(errorOf(WignerD([l, 0, m], 0.8, 0.5), want)).toBeLessThan(1e-13);
    }
  });

  it('the matrix is orthogonal for a large spin', () => {
    const j = 60.5;
    for (const m1 of [-60.5, -3.5, 40.5]) {
      let norm = 0;
      for (let m2 = -j; m2 <= j; m2++) norm += WignerD([j, m1, m2], 1.3) ** 2;
      expect(norm).toBeCloseTo(1, 11);
    }
  });

  it('one, two and three angles', () => {
    const d = WignerD([1.5, 0.5, -0.5], 0.9);
    expect(typeof d).toBe('number');
    expect(WignerD([1.5, 0.5, -0.5], 0.9, 0)).toEqual(new Complex(d, 0));
    expect(WignerD([1.5, 0.5, -0.5], 0, 0.9, 0.4)).toEqual(WignerD([1.5, 0.5, -0.5], 0.9, 0.4));
    expect(WignerD([2, 1, 1], 0)).toBe(1);
    expect(WignerD([2, 1, 0], 0)).toBe(0);
    // Rotation by 2 pi changes the sign for a half-integer spin.
    expect(WignerD([0.5, 0.5, 0.5], 2 * Math.PI)).toBeCloseTo(-1, 15);
  });

  it('out-of-range indices, NaN and wrong types', () => {
    expect(WignerD([1, 2, 0], 0.3)).toBe(0);
    expect(WignerD([1, 0, 0], NaN)).toBeNaN();
    expect(WignerD([1, 0, 0], 0.3, Infinity).re).toBeNaN();
    expect(() => WignerD([1.2, 0, 0], 0.3)).toThrow(RangeError);
    expect(() => WignerD([-1, 0, 0], 0.3)).toThrow(RangeError);
    expect(() => WignerD([1, 0.5, 0], 0.3)).toThrow(RangeError);
    expect(() => invokeRuntime(WignerD, 1, 0, 0, 0.3)).toThrow(TypeError);
    expect(() => invokeRuntime(WignerD, [1, 0, 0])).toThrow(TypeError);
    expect(() => invokeRuntime(WignerD, [1, 0, '0'], 0.3)).toThrow(TypeError);
    expect(() => invokeRuntime(WignerD, [1, 0, 0], '0.3')).toThrow(TypeError);
  });
});
