/**
 * #1622: the forms, options and errors of the symbolic and numeric sums, and the older functions
 * that now fall back to the exact rules. The expected values are exact identities.
 */
import { describe, it, expect } from 'vitest';
import {
  NProduct,
  NSum,
  NoClosedFormError,
  TruncateSum,
  inverseLaplace,
  inverseLaplaceTransform,
  laplace,
  symbolicProd,
  symbolicSum,
  symprod,
  symsum,
  zTransform,
} from '../../../src/index.js';
import { valueAt } from '../integral-transforms/reference-cases.js';

const number = (text: string, at: Record<string, number> = {}): number => valueAt(text, at)[0];

describe('#1622 symsum and symprod', () => {
  it('gives the indefinite sum F with F(k + 1) - F(k) = f(k)', () => {
    for (const f of [
      'k',
      'k^3 - 2*k',
      '2^k',
      'k*3^k',
      '1/(k*(k+1))',
      'sin(k)',
      'combinations(k,3)',
    ]) {
      const F = symsum(f, 'k');
      for (const k of [3, 6]) {
        expect(number(F, { k: k + 1 }) - number(F, { k })).toBeCloseTo(number(f, { k }), 10);
      }
    }
  });

  it('gives the indefinite product P with P(k + 1)/P(k) = f(k)', () => {
    for (const f of ['k', '1+1/k', '3*k^2', 'exp(k)', '(2*k+1)/(k+3)']) {
      const P = symprod(f, 'k');
      for (const k of [3, 6]) {
        expect(number(P, { k: k + 1 }) / number(P, { k })).toBeCloseTo(number(f, { k }), 10);
      }
    }
  });

  it('sums over all integers', () => {
    expect(symsum('1/2^abs(k)', 'k', -Infinity, Infinity)).toBe('3');
    expect(number(symsum('1/(k^2+1)', 'k', -Infinity, Infinity))).toBeCloseTo(
      Math.PI / Math.tanh(Math.PI),
      13
    );
    expect(number(symsum('exp(-abs(k))', 'k', -Infinity, Infinity))).toBeCloseTo(
      (Math.E + 1) / (Math.E - 1),
      13
    );
    expect(() => symsum('k', 'k', -Infinity, Infinity)).toThrow(NoClosedFormError);
  });

  it('gives Infinity for a divergent sum, 0 and 1 for an empty range', () => {
    expect(symsum('1/k', 'k', 1, Infinity)).toBe('Infinity');
    expect(symsum('2^k', 'k', 1, Infinity)).toBe('Infinity');
    expect(symprod('1+1/k', 'k', 1, Infinity)).toBe('Infinity');
    expect(symsum('k', 'k', 5, 2)).toBe('0');
    expect(symprod('k', 'k', 5, 2)).toBe('1');
    expect(symsum('x', 'k', 1, 3)).toBe('3*x');
  });

  it('checks the arguments', () => {
    for (const f of [symsum, symprod]) {
      expect(() => Reflect.apply(f, undefined, [null, 'k', 1, 3])).toThrow(TypeError);
      expect(() => f('k', '2k', 1, 3)).toThrow(RangeError);
      expect(() => f('k', 'k', 1, 1.5)).toThrow(RangeError);
      expect(() => f('k', 'k', NaN, 3)).toThrow(RangeError);
    }
  });

  it('TruncateSum writes out the first terms', () => {
    expect(TruncateSum('symsum(1/k^2, k, 1, Infinity)', 4)).toBe('205/144');
    expect(TruncateSum('1 + symsum(x^k/k!, k, 0, Infinity)', 3)).toBe('x^2/2 + x + 2');
    expect(TruncateSum('symsum(k, k, 1, 2)', 4)).toBe('3');
    expect(TruncateSum('symprod(1 + 1/k^2, k, 1, Infinity)', 2)).toBe('5/2');
    expect(TruncateSum('x', 2)).toBe('x');
    expect(TruncateSum('symsum(k, k, 1, n)', 0)).toBe('0');
    expect(() => TruncateSum('x', -1)).toThrow(RangeError);
    expect(() => TruncateSum('symsum(k, k, -Infinity, 1)', 2)).toThrow(RangeError);
    expect(() => Reflect.apply(TruncateSum, undefined, ['x', '2'])).toThrow(TypeError);
  });
});

describe('#1622 NSum and NProduct', () => {
  const inverseSquare = (k: number): number => 1 / k ** 2;
  const alternating = (k: number): number => (-1) ** k / (k + 1);

  it('takes a function or a text', () => {
    expect(NSum(inverseSquare, 1, Infinity)).toBeCloseTo(Math.PI ** 2 / 6, 12);
    expect(NSum('1/k^2', 'k', 1, Infinity)).toBeCloseTo(Math.PI ** 2 / 6, 12);
    expect(NSum((k) => k, 1, 10)).toBe(55);
    expect(NSum((k) => k, 5, 1)).toBe(0);
    expect(NProduct((k) => k, 1, 5)).toBe(120);
    expect(NProduct('k', 'k', 1, 0)).toBe(1);
    expect(NSum('1/(k-3)', 'k', 1, 5)).toBe(Infinity);
  });

  it('applies the method that the option names', () => {
    for (const method of ['AlternatingSigns', 'WynnEpsilon', 'LevinU'] as const) {
      expect(NSum(alternating, 0, Infinity, { method })).toBeCloseTo(Math.LN2, 12);
    }
    for (const method of ['EulerMaclaurin', 'Condensation'] as const) {
      expect(NSum(inverseSquare, 1, Infinity, { method })).toBeCloseTo(Math.PI ** 2 / 6, 9);
    }
    // The alternating rule does not fit a series with one sign.
    expect(() => NSum(inverseSquare, 1, Infinity, { method: 'AlternatingSigns' })).toThrow(
      /did not reach the tolerance/
    );
  });

  it('obeys tolerance and maxTerms', () => {
    const slow = (k: number): number => 1 / k ** 2 + (k % 7 === 0 ? 1 / k ** 2 : 0);
    expect(() => NSum(slow, 1, Infinity, { maxTerms: 200, tolerance: 1e-12 })).toThrow();
    expect(() => NProduct((k) => k, 1, 5000, { maxTerms: 200 })).toThrow(RangeError);
  });

  it('reports divergence', () => {
    for (const f of ['1/k', 'k', '(-1)^k', '1/sqrt(k)', '2^k']) {
      expect(() => NSum(f, 'k', 1, Infinity)).toThrow(/does not converge/);
    }
    expect(() => NProduct('1+1/k', 'k', 1, Infinity)).toThrow(/does not converge/);
  });

  it('checks the arguments', () => {
    expect(() => Reflect.apply(NSum, undefined, [3, 'k', 1, 5])).toThrow(TypeError);
    expect(() => Reflect.apply(NSum, undefined, ['k', 'k', 1, 'x'])).toThrow(TypeError);
    expect(() => Reflect.apply(NSum, undefined, [() => 'a', 1, 5])).toThrow(TypeError);
    expect(() => NSum(() => NaN, 1, 5)).toThrow(RangeError);
    expect(() => NSum('k', 'k', 1.5, 5)).toThrow(RangeError);
    expect(() => NSum('k', 'k', 1, 5, { tolerance: -1 })).toThrow(RangeError);
    expect(() => NSum('k', 'k', 1, 5, { foo: 1 } as object)).toThrow(RangeError);
    expect(() => NSum('k', 'k', 1, 5, { method: 'x' as 'LevinU' })).toThrow(RangeError);
  });
});

describe('#1622 the older names use the exact rules', () => {
  it('laplace and inverseLaplace', () => {
    for (const s of [2.5, 4]) {
      expect(number(laplace('sqrt(t)', 't', 's'), { s })).toBeCloseTo(
        Math.sqrt(Math.PI) / (2 * s ** 1.5),
        13
      );
    }
    expect(inverseLaplace('1', 's', 't')).toBe('dirac(t)');
    for (const t of [0.5, 2]) {
      expect(number(inverseLaplace('1/sqrt(s)', 's', 't'), { t })).toBeCloseTo(
        1 / Math.sqrt(Math.PI * t),
        12
      );
      expect(number(inverseLaplaceTransform('exp(-s)/s^2', 's', 't'), { t })).toBeCloseTo(
        Math.max(t - 1, 0),
        12
      );
    }
  });

  it('zTransform gives a closed form or throws (the case of the issue)', () => {
    for (const z of [2.5, 4]) {
      expect(number(zTransform('n^2', 'n', 'z'), { z })).toBeCloseTo(
        (z * (z + 1)) / (z - 1) ** 3,
        13
      );
    }
    expect(() => zTransform('log(n)', 'n', 'z')).toThrow(RangeError);
  });

  it('symbolicSum and symbolicProd', () => {
    const at = { n: 6 };
    expect(number(symbolicSum('k*2^k', 'k', 1, 'n'), at)).toBeCloseTo(642, 9);
    expect(number(symbolicProd('(k+1)/k', 'k', 1, 'n'), at)).toBeCloseTo(7, 12);
  });
});
