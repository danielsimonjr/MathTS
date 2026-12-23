/**
 * Scaled and shifted Gauss rules (#1632, rows 1-8), shifted orthogonal polynomials (rows 13-16)
 * and ZernikeR (row 68).
 *
 * Reference: SciPy 1.18.1 for the rules; the coefficients and the radial polynomials are exact
 * mpmath sums, which the generator checks against SciPy where it has the function.
 */
import { describe, it, expect } from 'vitest';
import {
  Poly1d,
  ZernikeR,
  rootsChebys,
  rootsGegenbauer,
  rootsGenlaguerre,
  rootsHermitenorm,
  rootsLaguerre,
  rootsShChebyt,
  rootsShChebyu,
  rootsShJacobi,
  rootsShLegendre,
  shChebyt,
  shChebyu,
  shJacobi,
  shLegendre,
  type GaussRule,
} from '../../../src/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';
import { failures, loadReference, type RefRow } from './oracle.js';

const ref = loadReference<Record<string, RefRow[]>>('polynomials');

const rules = {
  rootsChebys,
  rootsGegenbauer,
  rootsGenlaguerre,
  rootsHermitenorm,
  rootsShChebyt,
  rootsShChebyu,
  rootsShJacobi,
  rootsShLegendre,
};

describe('Gauss rules (#1632)', () => {
  it.each(Object.entries(rules))('%s matches SciPy', (name, rule) => {
    const pair = (...args: never[]): number[][] => {
      const { nodes, weights } = invokeRuntime(rule, ...args) as GaussRule;
      return [nodes, weights];
    };
    // The smallest nodes and weights come out of an eigenvalue iteration: 3.2e-13 measured.
    expect(failures(pair, ref[name], 1e-12, 1e-12)).toEqual([]);
  });

  it('integrates polynomials of degree 2n - 1 exactly', () => {
    const integrate = ({ nodes, weights }: GaussRule, f: (x: number) => number): number =>
      nodes.reduce((sum, x, i) => sum + weights[i] * f(x), 0);
    // integral_0^1 x^9 dx; integral of x^4 exp(-x^2/2) = 3 sqrt(2 pi).
    expect(integrate(rootsShLegendre(5), (x) => x ** 9)).toBeCloseTo(0.1, 14);
    expect(integrate(rootsHermitenorm(4), (x) => x ** 4)).toBeCloseTo(
      3 * Math.sqrt(2 * Math.PI),
      12
    );
    // integral_0^1 (1-x)^(p-q) x^(q-1) x^2 dx = B(q + 2, p - q + 1), p = 3, q = 2.
    expect(integrate(rootsShJacobi(3, 3, 2), (x) => x * x)).toBeCloseTo(1 / 20, 14);
  });

  it('is symmetric with an exact zero node, and rootsGenlaguerre is rootsLaguerre', () => {
    for (const alpha of [-0.25, 0, 0.5, 1, 3]) {
      const { nodes, weights } = rootsGegenbauer(7, alpha);
      expect(nodes[3]).toBe(0);
      for (let i = 0; i < 3; i++) {
        expect(nodes[i]).toBe(-nodes[6 - i]);
        expect(weights[i]).toBe(weights[6 - i]);
      }
    }
    expect(rootsGenlaguerre(6, 0.5)).toEqual(rootsLaguerre(6, 0.5));
  });

  it('rejects bad arguments', () => {
    for (const rule of Object.values(rules)) {
      expect(() => invokeRuntime(rule, 0, 1, 1)).toThrow(RangeError);
      expect(() => invokeRuntime(rule, 1.5, 1, 1)).toThrow(RangeError);
      expect(() => invokeRuntime(rule, NaN, 1, 1)).toThrow();
      expect(() => invokeRuntime(rule, '3', 1, 1)).toThrow();
    }
    expect(() => rootsGegenbauer(3, -0.5)).toThrow(RangeError);
    expect(() => rootsGegenbauer(3, NaN)).toThrow(RangeError);
    expect(() => rootsGenlaguerre(3, -1)).toThrow(RangeError);
    expect(() => rootsShJacobi(3, 1, 2)).toThrow(RangeError);
    expect(() => rootsShJacobi(3, 1, 0)).toThrow(RangeError);
    expect(() => invokeRuntime(rootsShJacobi, 3, 1)).toThrow(TypeError);
    expect(() => invokeRuntime(rootsGenlaguerre, 3, '1')).toThrow(TypeError);
  });
});

describe('shifted orthogonal polynomials (#1632)', () => {
  const families = { shChebyt, shChebyu, shLegendre, shJacobi };

  it.each(Object.entries(families))('%s has the exact coefficients', (name, family) => {
    const coefficients = (...args: never[]): number[] => [
      ...(invokeRuntime(family, ...args) as Poly1d).coeffs,
    ];
    expect(failures(coefficients, ref[name], name === 'shJacobi' ? 1e-14 : 1e-15)).toEqual([]);
  });

  it('returns a Poly1d that evaluates to the known end values', () => {
    // T*_n(1) = 1, U*_n(1) = n + 1, P*_n(1) = 1, and (-1)^n times that at 0.
    for (const n of [1, 4, 9]) {
      const sign = n % 2 === 0 ? 1 : -1;
      expect([shChebyt(n).eval(1), shChebyt(n).eval(0)]).toEqual([1, sign]);
      expect([shChebyu(n).eval(1), shChebyu(n).eval(0)]).toEqual([n + 1, sign * (n + 1)]);
      expect([shLegendre(n).eval(1), shLegendre(n).eval(0)]).toEqual([1, sign]);
    }
    expect(shLegendre(3)).toBeInstanceOf(Poly1d);
    expect(shLegendre(4, true).coeffs[0]).toBe(1);
  });

  it('is accurate for a high degree', () => {
    // The leading coefficient of P*_60 is C(120, 60).
    expect(shLegendre(60).coeffs[0]).toBe(9.661490884036332e34);
    expect(shChebyt(60).coeffs[0]).toBe(2 ** 119);
  });

  it('rejects bad arguments', () => {
    for (const family of Object.values(families)) {
      expect(() => invokeRuntime(family, -1, 1, 1)).toThrow(RangeError);
      expect(() => invokeRuntime(family, 1.5, 1, 1)).toThrow(RangeError);
      expect(() => invokeRuntime(family, 1e9, 1, 1)).toThrow(RangeError);
      expect(() => invokeRuntime(family, '2', 1, 1)).toThrow(TypeError);
    }
    expect(() => invokeRuntime(shChebyt, 2, 1)).toThrow(TypeError);
    expect(() => shJacobi(2, 1, 2)).toThrow(RangeError);
    expect(() => shJacobi(2, NaN, 1)).toThrow(RangeError);
    expect(() => invokeRuntime(shJacobi, 2, '3', 1)).toThrow(TypeError);
  });
});

describe('ZernikeR (#1632)', () => {
  it('matches the exact sum', () => {
    expect(failures(ZernikeR, ref.ZernikeR, 1e-13, 1e-3)).toEqual([]);
  });

  it('special values, vectors and wrong types', () => {
    expect(ZernikeR(100, 0, 1)).toBeCloseTo(1, 12);
    expect(ZernikeR(3, 1, NaN)).toBeNaN();
    expect(ZernikeR(3, 2, 0.5)).toBe(0);
    expect(ZernikeR(2, 0, [0, 1])).toEqual([-1, 1]);
    expect(ZernikeR(2, 0, new Float64Array([0, 1]))).toEqual(new Float64Array([-1, 1]));
    expect(ZernikeR(2, 0, [])).toEqual([]);
    expect(() => ZernikeR(-1, 0, 0.5)).toThrow(RangeError);
    expect(() => ZernikeR(2, 0.5, 0.5)).toThrow(RangeError);
    expect(() => ZernikeR([1, 2], 0, [0.1, 0.2, 0.3])).toThrow(RangeError);
    expect(() => invokeRuntime(ZernikeR, 2, 0, '1')).toThrow(TypeError);
    expect(() => invokeRuntime(ZernikeR, 2, 0)).toThrow(TypeError);
  });
});
