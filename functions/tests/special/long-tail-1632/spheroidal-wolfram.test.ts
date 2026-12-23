/**
 * Spheroidal functions in the Wolfram convention (#1632, rows 27-34).
 *
 * No Wolfram kernel is available. The reference values come from the power series of the
 * differential equation with the definitions of DLMF chapter 30, in mpmath 1.3.0 at 200 digits
 * (`long-tail-1632-ref.py`), which is a different basis from the Legendre expansion of the
 * implementation. SciPy 1.18.1 `pro_rad1` and `pro_rad2` give the radial functions near z = 1.
 */
import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import {
  SpheroidalJoiningFactor,
  SpheroidalPS,
  SpheroidalPSPrime,
  SpheroidalQS,
  SpheroidalQSPrime,
  SpheroidalRadialFactor,
  SpheroidalS1,
  SpheroidalS1Prime,
  SpheroidalS2,
  SpheroidalS2Prime,
} from '../../../src/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';
import { decode, errorOf, loadReference, type RefValue } from './oracle.js';

type Pair = [number, number];

const ref = loadReference<{
  angular: {
    n: number;
    m: number;
    gamma: RefValue;
    factor: number;
    factorNegative: number;
    values: { x: number; ps: Pair; qs: Pair }[];
  }[];
  radial: {
    n: number;
    m: number;
    gamma: number;
    joining: number;
    values: { z: number; s1: Pair; s2: Pair }[];
  }[];
  scipy: {
    n: number;
    m: number;
    gamma: number;
    z: number;
    s1: Pair;
    s2: Pair;
    wronskian: number;
  }[];
}>('spheroidal');

/** The norm of P_n^m squared times (2n+1)/2: `(n+m)!/(n-m)!`. */
function factorialRatio(n: number, m: number): number {
  let r = 1;
  for (let k = n - m + 1; k <= n + m; k++) r *= k;
  return r;
}

describe('angular spheroidal functions (#1632)', () => {
  it.each(ref.angular)('n=$n m=$m gamma=$gamma', (row) => {
    const { n, m } = row;
    const gamma = decode(row.gamma) as number | Complex;
    // The factors lose about exp(gamma) in cancellation: 1e-12 up to gamma = 6.
    expect(errorOf(SpheroidalRadialFactor(n, m, gamma), row.factor)).toBeLessThan(1e-12);
    expect(errorOf(SpheroidalRadialFactor(n, -m, gamma), row.factorNegative)).toBeLessThan(1e-12);
    const ratio = factorialRatio(n, m);
    for (const { x, ps, qs } of row.values) {
      const floor = 1e-2 * Math.hypot(...ps);
      expect(errorOf(SpheroidalPS(n, m, gamma, x), ps[0], floor)).toBeLessThan(1e-12);
      expect(errorOf(SpheroidalPSPrime(n, m, gamma, x), ps[1], floor)).toBeLessThan(1e-12);
      const floorQ = 1e-2 * Math.hypot(...qs);
      expect(errorOf(SpheroidalQS(n, m, gamma, x), qs[0], floorQ)).toBeLessThan(1e-11);
      expect(errorOf(SpheroidalQSPrime(n, m, gamma, x), qs[1], floorQ)).toBeLessThan(1e-11);
      // The order -m is (-1)^m (n-m)!/(n+m)! times the order m.
      const factor = (m % 2 === 0 ? 1 : -1) / ratio;
      expect(errorOf(SpheroidalPS(n, -m, gamma, x), factor * ps[0], floor / ratio)).toBeLessThan(
        1e-12
      );
      expect(errorOf(SpheroidalQS(n, -m, gamma, x), factor * qs[0], floorQ / ratio)).toBeLessThan(
        1e-11
      );
    }
  });

  it('gamma = 0 gives the Ferrers functions', () => {
    const x = 0.3;
    const s = Math.sqrt(1 - x * x);
    const at = Math.atanh(x);
    expect(SpheroidalPS(2, 1, 0, x)).toBeCloseTo(-3 * x * s, 14);
    expect(SpheroidalPSPrime(2, 1, 0, x)).toBeCloseTo(-3 * s + (3 * x * x) / s, 14);
    expect(SpheroidalPS(3, 2, 0, x)).toBeCloseTo(15 * x * s * s, 13);
    expect(SpheroidalQS(0, 0, 0, x)).toBeCloseTo(at, 14);
    expect(SpheroidalQSPrime(0, 0, 0, x)).toBeCloseTo(1 / (s * s), 14);
    expect(SpheroidalQS(1, 0, 0, x)).toBeCloseTo(x * at - 1, 14);
    // DLMF 14.5.8 with the Condon-Shortley phase: Q_1^1 = -s (atanh x + x / s^2).
    expect(SpheroidalQS(1, 1, 0, x)).toBeCloseTo(-s * (at + x / (s * s)), 14);
    expect(SpheroidalRadialFactor(4, 2, 0)).toBeCloseTo(1, 14);
    expect(SpheroidalRadialFactor(4, -2, 0)).toBeCloseTo(1, 14);
  });

  it('the end points and the parity', () => {
    expect(SpheroidalPS(3, 1, 2, 1)).toBe(0);
    expect(Math.abs(SpheroidalPSPrime(3, 1, 2, 1))).toBe(Infinity);
    // P_3^1 = -s (15x^2 - 3)/2 is negative inside x = 1, so it rises to 0 there.
    expect(SpheroidalPSPrime(3, 1, 0, 1)).toBe(Infinity);
    expect(SpheroidalPSPrime(3, 2, 0, 1)).toBeCloseTo(-30, 12);
    expect(SpheroidalPSPrime(3, 3, 2, -1)).toBe(0);
    const h = 1e-6;
    const slope = (SpheroidalPS(4, 2, 1.5, 1) - SpheroidalPS(4, 2, 1.5, 1 - h)) / h;
    expect(errorOf(SpheroidalPSPrime(4, 2, 1.5, 1), slope)).toBeLessThan(1e-4);
    expect(SpheroidalPS(4, 1, 2, -0.6)).toBeCloseTo(-SpheroidalPS(4, 1, 2, 0.6), 13);
    expect(SpheroidalQS(4, 1, 2, -0.6)).toBeCloseTo(SpheroidalQS(4, 1, 2, 0.6), 13);
  });

  it('large gamma: the functions satisfy the differential equation or throw', () => {
    // PS needs no cancelling normalisation, so it works at gamma = 100: the norm is exact.
    let norm = 0;
    const steps = 4000;
    for (let i = 0; i < steps; i++) {
      const x = -1 + (2 * (i + 0.5)) / steps;
      norm += (SpheroidalPS(2, 0, 100, x) ** 2 * 2) / steps;
    }
    expect(norm).toBeCloseTo(2 / 5, 9);
    expect(() => SpheroidalRadialFactor(0, 0, 100)).toThrow(/too large/);
    expect(() => SpheroidalQS(0, 0, 100, 0.5)).toThrow(RangeError);
    expect(() => SpheroidalS1(0, 0, 100, 2)).toThrow(RangeError);
    // A large n - m keeps the factors accurate at the same gamma.
    expect(Number.isFinite(SpheroidalS1(120, 0, 100, 1.5))).toBe(true);
  });
});

describe('radial spheroidal functions (#1632)', () => {
  it.each(ref.radial)('n=$n m=$m gamma=$gamma', (row) => {
    const { n, m, gamma } = row;
    expect(errorOf(SpheroidalJoiningFactor(n, m, gamma), row.joining)).toBeLessThan(1e-11);
    for (const { z, s1, s2 } of row.values) {
      const floor1 = 1e-2 * Math.hypot(...s1);
      const floor2 = 1e-2 * Math.hypot(...s2);
      expect(errorOf(SpheroidalS1(n, m, gamma, z), s1[0], floor1)).toBeLessThan(1e-11);
      expect(errorOf(SpheroidalS1Prime(n, m, gamma, z), s1[1], floor1)).toBeLessThan(1e-11);
      expect(errorOf(SpheroidalS2(n, m, gamma, z), s2[0], floor2)).toBeLessThan(1e-11);
      expect(errorOf(SpheroidalS2Prime(n, m, gamma, z), s2[1], floor2)).toBeLessThan(1e-11);
    }
  });

  it('matches SciPy near z = 1 and keeps the Wronskian', () => {
    // SciPy's own Wronskian measures its error: it is off by up to 5e-4 in some rows.
    expect(ref.scipy.filter((r) => Math.abs(r.wronskian - 1) < 1e-8).length).toBeGreaterThan(6);
    for (const { n, m, gamma, z, s1, s2, wronskian } of ref.scipy) {
      const a = SpheroidalS1(n, m, gamma, z);
      const da = SpheroidalS1Prime(n, m, gamma, z);
      const b = SpheroidalS2(n, m, gamma, z);
      const db = SpheroidalS2Prime(n, m, gamma, z);
      expect((a * db - da * b) * gamma * (z * z - 1)).toBeCloseTo(1, 10);
      if (Math.abs(wronskian - 1) > 1e-8) continue;
      const tolerance = 1e-9;
      expect(errorOf([a, da], s1, 1e-2 * Math.hypot(...s1))).toBeLessThan(tolerance);
      expect(errorOf([b, db], s2, 1e-2 * Math.hypot(...s2))).toBeLessThan(tolerance);
    }
  });

  it('S1 = K PS for z > 1, for both signs of m', () => {
    // At gamma -> 0 the joining factor is that of j_n against P_n (type 3):
    // K = gamma^n n! 2^n (n-m)! / ((2n+1)!! (2n)!) for the leading power.
    const g = 1e-4;
    const n = 3;
    for (const m of [0, 1, -1, 2]) {
      const leading = (g ** n * 6 * 8 * factorialOf(n - m)) / (105 * 720);
      expect(errorOf(SpheroidalJoiningFactor(n, m, g), leading)).toBeLessThan(1e-7);
      expect(SpheroidalS1(n, m, g, 2)).toBe(SpheroidalS1(n, -m, g, 2));
    }
  });

  it('limits and signs', () => {
    expect(SpheroidalS1(0, 0, 0, 2)).toBe(1);
    expect(SpheroidalS1(2, 1, 0, 2)).toBe(0);
    expect(SpheroidalS2(2, 1, 0, 2)).toBe(-Infinity);
    expect(SpheroidalS2(2, 1, 3, 1)).toBe(-Infinity);
    expect(SpheroidalS2Prime(2, 1, 3, 1)).toBe(Infinity);
    expect(SpheroidalS1(2, 1, 3, 1)).toBe(0);
    expect(SpheroidalS1Prime(2, 1, 3, 1)).toBe(Infinity);
    expect(SpheroidalS1(2, 1, 3, Infinity)).toBe(0);
    expect(SpheroidalS2(2, 1, 3, Infinity)).toBe(0);
    expect(SpheroidalJoiningFactor(0, 0, 0)).toBe(1);
    // j_n(-x) = (-1)^n j_n(x), y_n(-x) = (-1)^(n+1) y_n(x).
    expect(SpheroidalS1(3, 1, -2, 1.7)).toBe(-SpheroidalS1(3, 1, 2, 1.7));
    expect(SpheroidalS2(3, 1, -2, 1.7)).toBe(SpheroidalS2(3, 1, 2, 1.7));
    expect(SpheroidalJoiningFactor(3, 1, -2)).toBe(-SpheroidalJoiningFactor(3, 1, 2));
    // Large z: S1 -> j_n(gamma z), which is cos(x - (n+1) pi/2)/x to first order.
    const x = 2 * 1e6;
    expect(SpheroidalS1(0, 0, 2, 1e6) * x).toBeCloseTo(Math.sin(x), 5);
    expect(SpheroidalS2(0, 0, 2, 1e6) * x).toBeCloseTo(-Math.cos(x), 5);
  });
});

function factorialOf(n: number): number {
  return n <= 1 ? 1 : n * factorialOf(n - 1);
}

describe('spheroidal argument checks (#1632)', () => {
  const angular = [SpheroidalPS, SpheroidalPSPrime, SpheroidalQS, SpheroidalQSPrime];
  const radial = [SpheroidalS1, SpheroidalS1Prime, SpheroidalS2, SpheroidalS2Prime];
  const isAngular = new Set<unknown>(angular);
  it('NaN gives NaN, wrong types and ranges throw', () => {
    for (const f of [...angular, ...radial]) {
      const z = isAngular.has(f) ? 0.5 : 1.5;
      expect(f(1, 0, NaN, z)).toBeNaN();
      expect(f(1, 0, 1, NaN)).toBeNaN();
      expect(() => f(-1, 0, 1, z)).toThrow(RangeError);
      expect(() => f(1.5, 0, 1, z)).toThrow(RangeError);
      expect(() => f(1, 2, 1, z)).toThrow(RangeError);
      expect(() => f(1, 0, 1e6, z)).toThrow(RangeError);
      expect(() => f(1, 0, Infinity, z)).toThrow(RangeError);
      expect(() => invokeRuntime(f, '1', 0, 1, z)).toThrow(TypeError);
      expect(() => invokeRuntime(f, 1, 0, 'a', z)).toThrow(TypeError);
      expect(() => invokeRuntime(f, 1, 0, 1, '2')).toThrow(TypeError);
      expect(() => invokeRuntime(f, 1, 0, new Complex(1, 1), z)).toThrow(RangeError);
    }
    for (const f of angular) expect(() => f(1, 0, 1, 1.5)).toThrow(RangeError);
    expect(() => SpheroidalQS(1, 0, 1, 1)).toThrow(RangeError);
    for (const f of radial) {
      expect(() => f(1, 0, 1, 0.5)).toThrow(RangeError);
      expect(() => invokeRuntime(f, 1, 0, new Complex(0, 1), 2)).toThrow(RangeError);
    }
    expect(SpheroidalRadialFactor(1, 0, NaN)).toBeNaN();
    expect(SpheroidalJoiningFactor(1, 0, NaN)).toBeNaN();
    expect(() => SpheroidalRadialFactor(1, 2, 1)).toThrow(RangeError);
    expect(() => invokeRuntime(SpheroidalJoiningFactor, 1, 0, '1')).toThrow(TypeError);
  });
});
