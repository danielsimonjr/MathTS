/**
 * Weierstrass functions and the Siegel theta function (#1632, rows 17 and 40-55).
 *
 * No Wolfram kernel is available. The reference values are independent derivations in mpmath
 * 1.3.0 at 40 digits (`long-tail-1632-ref.py`): half-periods from the period integrals, invariants
 * and roots from theta constants, P', zeta and sigma from Jacobi theta functions, and the Siegel
 * theta function from the plain sum over a box of lattice points.
 */
import { describe, it, expect } from 'vitest';
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  SiegelTheta,
  WeierstrassE1,
  WeierstrassE2,
  WeierstrassE3,
  WeierstrassEta1,
  WeierstrassEta2,
  WeierstrassEta3,
  WeierstrassHalfPeriodW1,
  WeierstrassHalfPeriodW2,
  WeierstrassHalfPeriodW3,
  WeierstrassHalfPeriods,
  WeierstrassInvariantG2,
  WeierstrassInvariantG3,
  WeierstrassInvariants,
  WeierstrassP,
  WeierstrassPPrime,
  WeierstrassSigma,
  WeierstrassZeta,
  type WeierstrassScalar,
} from '../../../src/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';
import { decode, errorOf, loadReference, type RefValue } from './oracle.js';

interface LatticeRow {
  g: RefValue;
  w1: RefValue;
  w3: RefValue;
  e: RefValue[];
  eta: RefValue[];
  values: { z: RefValue; prime: RefValue; zeta: RefValue; sigma: RefValue }[];
}

const ref = loadReference<{
  real: LatticeRow[];
  complex: LatticeRow[];
  fromPeriods: { w1: RefValue; w3: RefValue; g: RefValue }[];
  siegel: {
    omega: RefValue;
    s: RefValue;
    nu1: RefValue | null;
    nu2: RefValue | null;
    value: RefValue;
  }[];
}>('weierstrass-theta');

const pair = (v: RefValue): [WeierstrassScalar, WeierstrassScalar] =>
  decode(v) as [WeierstrassScalar, WeierstrassScalar];
const scalar = (v: RefValue): WeierstrassScalar => decode(v) as WeierstrassScalar;
const asComplex = (v: WeierstrassScalar): Complex => (isComplex(v) ? v : new Complex(v, 0));

describe('Weierstrass functions of the invariants (#1632)', () => {
  it.each(ref.real)('real invariants $g', (row) => {
    const g = pair(row.g);
    expect(errorOf(WeierstrassHalfPeriodW1(g), scalar(row.w1))).toBeLessThan(1e-14);
    expect(errorOf(WeierstrassHalfPeriodW3(g), scalar(row.w3))).toBeLessThan(1e-14);
    const [w1, w3] = WeierstrassHalfPeriods(g).map(asComplex);
    expect(errorOf([w1, w3], [asComplex(scalar(row.w1)), scalar(row.w3)])).toBeLessThan(1e-14);
    const w2 = asComplex(WeierstrassHalfPeriodW2(g));
    expect(Math.hypot(w1.re + w2.re + w3.re, w1.im + w2.im + w3.im)).toBeLessThan(1e-15);

    const roots = [WeierstrassE1(g), WeierstrassE2(g), WeierstrassE3(g)].map(asComplex);
    expect(errorOf(roots, decode(row.e), 1)).toBeLessThan(1e-13);
    const etas = [WeierstrassEta1(g), WeierstrassEta2(g), WeierstrassEta3(g)].map(asComplex);
    expect(errorOf(etas, decode(row.eta), 0.1)).toBeLessThan(1e-13);
    expect(typeof WeierstrassEta1(g)).toBe('number');

    // The invariants of the half-periods are the start values.
    expect(errorOf(WeierstrassInvariants(WeierstrassHalfPeriods(g)), g, 1)).toBeLessThan(1e-12);

    for (const v of row.values) {
      const z = scalar(v.z);
      expect(errorOf(WeierstrassPPrime(z, g), decode(v.prime), 1e-2)).toBeLessThan(1e-12);
      expect(errorOf(WeierstrassZeta(z, g), decode(v.zeta), 1e-1)).toBeLessThan(1e-12);
      expect(errorOf(WeierstrassSigma(z, g), decode(v.sigma), 1e-3)).toBeLessThan(1e-12);
      expect(WeierstrassPPrime(z, g[0], g[1])).toEqual(WeierstrassPPrime(z, g));
    }
  });

  it.each(ref.complex)('complex invariants $g', (row) => {
    const g = pair(row.g);
    // P', zeta and sigma belong to the lattice, not to a basis.
    for (const v of row.values) {
      const z = scalar(v.z);
      expect(errorOf(WeierstrassPPrime(z, g), decode(v.prime), 1e-1)).toBeLessThan(1e-11);
      expect(errorOf(WeierstrassZeta(z, g), decode(v.zeta), 1e-1)).toBeLessThan(1e-11);
      expect(errorOf(WeierstrassSigma(z, g), decode(v.sigma), 1e-3)).toBeLessThan(1e-11);
    }
    // The three roots are those of the reference in some order.
    const want = decode(row.e) as Complex[];
    const roots = [WeierstrassE1(g), WeierstrassE2(g), WeierstrassE3(g)].map(asComplex);
    for (const e of want) {
      expect(Math.min(...roots.map((r) => errorOf(r, e, 1)))).toBeLessThan(1e-12);
    }
    // The half-periods generate the same lattice: integer coordinates with determinant 1.
    const [w1, w3] = WeierstrassHalfPeriods(g).map(asComplex);
    const [r1, r3] = [scalar(row.w1), scalar(row.w3)].map(asComplex);
    const det = r1.re * r3.im - r1.im * r3.re;
    const coordinates = [w1, w3].flatMap((w) => [
      (w.re * r3.im - w.im * r3.re) / det,
      (r1.re * w.im - r1.im * w.re) / det,
    ]);
    const integers = coordinates.map(Math.round);
    expect(errorOf(coordinates, integers, 1)).toBeLessThan(1e-12);
    expect(integers[0] * integers[3] - integers[1] * integers[2]).toBe(1);
    const back = WeierstrassInvariants([w1, w3]);
    expect(errorOf(back, g, 1)).toBeLessThan(1e-11);
    expect(WeierstrassInvariantG2([w1, w3])).toEqual(back[0]);
    expect(WeierstrassInvariantG3(w1, w3)).toEqual(back[1]);
    // e_i = P(w_i): P' vanishes there. eta_i = zeta(w_i).
    const etas = [WeierstrassEta1(g), WeierstrassEta2(g), WeierstrassEta3(g)].map(asComplex);
    const halves = [w1, asComplex(WeierstrassHalfPeriodW2(g)), w3];
    halves.forEach((w, i) => {
      const slope = asComplex(WeierstrassPPrime(w, g));
      const scale = 1 + Math.hypot(roots[i].re, roots[i].im) ** 1.5;
      expect(Math.hypot(slope.re, slope.im) / scale).toBeLessThan(1e-11);
      expect(errorOf(WeierstrassZeta(w, g), etas[i], 0.1)).toBeLessThan(1e-11);
    });
    // Legendre's relation: eta1 w3 - eta3 w1 = i pi / 2.
    const [n1, , n3] = etas;
    expect(n1.re * w3.re - n1.im * w3.im - n3.re * w1.re + n3.im * w1.im).toBeCloseTo(0, 11);
    expect(n1.re * w3.im + n1.im * w3.re - n3.re * w1.im - n3.im * w1.re).toBeCloseTo(
      Math.PI / 2,
      11
    );
  });

  it('the invariants of given half-periods', () => {
    for (const row of ref.fromPeriods) {
      const [w1, w3] = [scalar(row.w1), scalar(row.w3)];
      expect(errorOf(WeierstrassInvariants([w1, w3]), decode(row.g), 1)).toBeLessThan(1e-13);
      const [g2, g3] = pair(row.g);
      expect(errorOf(WeierstrassInvariantG2([w1, w3]), g2, 1)).toBeLessThan(1e-13);
      expect(errorOf(WeierstrassInvariantG3([w1, w3]), g3, 1)).toBeLessThan(1e-13);
      // Another basis of the same lattice, and the opposite orientation.
      const [a, b] = [asComplex(w1), asComplex(w3)];
      const sum = new Complex(3 * a.re + b.re, 3 * a.im + b.im);
      expect(errorOf(WeierstrassInvariants([a, sum]), decode(row.g), 1)).toBeLessThan(1e-12);
      expect(errorOf(WeierstrassInvariants([b, a]), decode(row.g), 1)).toBeLessThan(1e-12);
    }
  });

  it("agrees with WeierstrassP: P'^2 = 4 P^3 - g2 P - g3", () => {
    for (const [g2, g3] of [
      [4, 0],
      [1, 1],
      [-2, 3],
    ]) {
      for (const z of [0.3, 1.1, 2.6]) {
        const p = WeierstrassP(z, [g2, g3]);
        const d = WeierstrassPPrime(z, [g2, g3]);
        const cubic = 4 * p ** 3 - g2 * p - g3;
        expect(Math.abs(d * d - cubic) / Math.max(1, d * d)).toBeLessThan(1e-11);
      }
    }
  });

  it('a zero discriminant uses the elementary limits', () => {
    // g2 = g3 = 0: P = 1/z^2.
    expect(WeierstrassPPrime(0.5, [0, 0])).toBe(-16);
    expect(WeierstrassZeta(0.5, [0, 0])).toBe(2);
    expect(WeierstrassSigma(0.5, [0, 0])).toBe(0.5);
    expect(WeierstrassHalfPeriods([0, 0])[0]).toBe(Infinity);
    expect([WeierstrassE1([0, 0]), WeierstrassEta1([0, 0])]).toEqual([0, 0]);
    // g2 = 12, g3 = 8: e1 = 2, e2 = e3 = -1; P = 3/sin^2(sqrt(3) z) - 1. g3 = -8 mirrors it.
    const s = Math.sqrt(3);
    const z = 0.7;
    const sin = Math.sin(s * z);
    const sinh = Math.sinh(s * z);
    const near = (a: WeierstrassScalar, b: number): void =>
      expect(errorOf(a, b)).toBeLessThan(1e-14);
    near(WeierstrassPPrime(z, [12, 8]), (-6 * s * Math.cos(s * z)) / sin ** 3);
    near(WeierstrassZeta(z, [12, 8]), z + s / Math.tan(s * z));
    near(WeierstrassSigma(z, [12, 8]), (sin / s) * Math.exp((z * z) / 2));
    near(WeierstrassPPrime(z, [12, -8]), (-6 * s * Math.cosh(s * z)) / sinh ** 3);
    near(WeierstrassZeta(z, [12, -8]), -z + s / Math.tanh(s * z));
    near(WeierstrassSigma(z, [12, -8]), (sinh / s) * Math.exp((-z * z) / 2));
    near(WeierstrassHalfPeriodW1([12, 8]), Math.PI / (2 * s));
    near(WeierstrassEta1([12, 8]), Math.PI / (2 * s));
    near(WeierstrassE1([12, 8]), 2);
    near(WeierstrassE3([12, -8]), -2);
    expect(WeierstrassHalfPeriodW1([12, -8])).toBe(Infinity);
    const w3 = asComplex(WeierstrassHalfPeriodW3([12, -8]));
    expect([w3.re, w3.im]).toEqual([0, WeierstrassHalfPeriodW1([12, 8])]);
    // Continuity: a tiny discriminant gives nearly the same values.
    expect(
      errorOf(WeierstrassZeta(z, [12, 8 * (1 - 1e-9)]), WeierstrassZeta(z, [12, 8]))
    ).toBeLessThan(1e-8);
    // cot(v) far from the real axis does not overflow.
    const far = asComplex(WeierstrassZeta(new Complex(0.1, 900), [12, 8]));
    expect(errorOf(far, new Complex(0.1, 900 - s))).toBeLessThan(1e-14);
  });

  it('poles, NaN, infinities and wrong types', () => {
    expect(WeierstrassPPrime(0, [4, 1])).toBe(-Infinity);
    expect(WeierstrassZeta(0, [4, 1])).toBe(Infinity);
    expect(WeierstrassSigma(0, [4, 1])).toBe(0);
    for (const f of [WeierstrassPPrime, WeierstrassZeta, WeierstrassSigma]) {
      expect(f(NaN, [4, 1])).toBeNaN();
      expect(f(Infinity, [4, 1])).toBeNaN();
      expect(f(1, [NaN, 1])).toBeNaN();
      expect(() => f(1, [Infinity, 1])).toThrow(RangeError);
      expect(() => invokeRuntime(f, '1', [4, 1])).toThrow(TypeError);
      expect(() => invokeRuntime(f, 1, [4])).toThrow(TypeError);
      expect(() => invokeRuntime(f, 1, 4)).toThrow(TypeError);
      expect(() => invokeRuntime(f, 1, [4, 'a'])).toThrow(TypeError);
    }
    expect(WeierstrassE1([NaN, 1])).toBeNaN();
    expect(WeierstrassHalfPeriods([NaN, 1])).toEqual([NaN, NaN]);
    expect(() => invokeRuntime(WeierstrassE1, [])).toThrow(TypeError);
    expect(() => invokeRuntime(WeierstrassEta1, null)).toThrow(TypeError);
    expect(() => WeierstrassHalfPeriods([4, Infinity])).toThrow(RangeError);
    // Complex invariants with a zero discriminant: g2 = 12 c^2, g3 = 8 c^3 with c = i.
    expect(() => WeierstrassZeta(1, [-12, new Complex(0, -8)])).toThrow(RangeError);
    expect(() => WeierstrassInvariants([1, 2])).toThrow(RangeError);
    expect(() => WeierstrassInvariants([0, new Complex(0, 1)])).toThrow(RangeError);
    expect(() => WeierstrassInvariantG2([1, new Complex(0, Infinity)])).toThrow(RangeError);
    expect(WeierstrassInvariantG3([NaN, new Complex(0, 1)])).toBeNaN();
    expect(() => invokeRuntime(WeierstrassInvariants, 1)).toThrow(TypeError);
  });
});

describe('SiegelTheta (#1632)', () => {
  it('matches the box sum', () => {
    for (const row of ref.siegel) {
      const omega = decode(row.omega) as Complex[][];
      const s = decode(row.s) as Complex[];
      const got =
        row.nu1 === null || row.nu2 === null
          ? SiegelTheta(omega, s)
          : SiegelTheta([decode(row.nu1) as number[], decode(row.nu2) as number[]], omega, s);
      expect(errorOf(got, decode(row.value))).toBeLessThan(1e-13);
    }
  });

  it('is quasi-periodic, and does not depend on an integer shift of nu1', () => {
    const omega = [
      [new Complex(0.2, 1.1), new Complex(0.3, 0.2)],
      [new Complex(0.3, 0.2), new Complex(-0.4, 0.9)],
    ];
    const s = [new Complex(0.1, 0.2), new Complex(-0.3, 0.1)];
    const base = SiegelTheta(omega, s);
    expect(errorOf(SiegelTheta(omega, [new Complex(1.1, 0.2), s[1]]), base)).toBeLessThan(1e-14);
    expect(
      errorOf(
        SiegelTheta(
          [
            [3, -2],
            [0, 0],
          ],
          omega,
          s
        ),
        base
      )
    ).toBeLessThan(1e-14);
    // A large imaginary part moves the centre of the sum: theta(s + Omega e1) =
    // exp(-i pi (Omega_11 + 2 s_1)) theta(s).
    const moved = SiegelTheta(omega, [new Complex(0.3, 1.3), new Complex(0, 0.3)]);
    const size = Math.exp(Math.PI * (1.1 + 0.4));
    const angle = -Math.PI * (0.2 + 0.2);
    const c = size * Math.cos(angle);
    const d = size * Math.sin(angle);
    expect(
      errorOf(moved, new Complex(c * base.re - d * base.im, c * base.im + d * base.re))
    ).toBeLessThan(1e-13);
  });

  it('rejects bad arguments', () => {
    const i = new Complex(0, 1);
    expect(() => invokeRuntime(SiegelTheta, 1, [0])).toThrow(TypeError);
    expect(() => invokeRuntime(SiegelTheta, [], [])).toThrow(TypeError);
    expect(() => invokeRuntime(SiegelTheta, [[i, i]], [0])).toThrow(TypeError);
    expect(() => invokeRuntime(SiegelTheta, [[i]], ['0'])).toThrow(TypeError);
    expect(() => invokeRuntime(SiegelTheta, [[i]], 0)).toThrow(TypeError);
    expect(() => invokeRuntime(SiegelTheta, [1, 2, 3], [[i]], [0])).toThrow(TypeError);
    expect(() => SiegelTheta([[i]], [0, 1])).toThrow(RangeError);
    expect(() => SiegelTheta([[1]], [0])).toThrow(/positive definite/);
    expect(() => SiegelTheta([[new Complex(0, Infinity)]], [0])).toThrow(RangeError);
    expect(() =>
      SiegelTheta(
        [
          [i, new Complex(0.5, 0)],
          [0, i],
        ],
        [0, 0]
      )
    ).toThrow(/symmetric/);
    const flat = [0, 1, 2].map((r) => [0, 1, 2].map((k) => new Complex(0, r === k ? 1e-7 : 0)));
    expect(() => SiegelTheta(flat, [0, 0, 0])).toThrow(/lattice points/);
    expect(SiegelTheta([[i]], [NaN]).re).toBeNaN();
  });
});
