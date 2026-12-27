/**
 * Issue #1625 (rows 19, 45, 71, 80) and #1626 row 1: algebraic numbers and number fields. Minimal
 * polynomials and coordinates come from SymPy 1.14.0 (`number-fields-1625-ref.py` writes
 * `number-fields-1625-ref.json`). `RootApproximant` has no counterpart in SymPy: its oracle is the
 * polynomial of the number that was rounded. An isolating interval is checked by its definition.
 */
import { Complex, Fraction } from '@danielsimonjr/mathts-core';
import { describe, expect, it } from 'vitest';
import {
  IsolatingInterval,
  type IsolatingRectangle,
  QuadraticIrrationalQ,
  RootApproximant,
  ToNumberField,
  minimalPolynomial,
} from '../../../../cas/src/domain/index.js';
import { algebraicNumber } from '../../../src/numbertheory/parity-1662/algebraic-number.js';
import { asPair, expectPair, pairFrom, wrongType } from '../exact-text.js';
import ref from './number-fields-1625-ref.json' with { type: 'json' };

const plain = (c: readonly Fraction[]): string[] => c.map((v) => v.toFraction());
const trimmed = (c: string[]): string[] => {
  const out = [...c];
  while (out.length > 1 && out.at(-1) === '0') out.pop();
  return out;
};
const isRectangle = (
  v: readonly [Fraction, Fraction] | IsolatingRectangle
): v is IsolatingRectangle => Array.isArray(v[0]);

describe('ToNumberField', () => {
  it.each(ref.field)('$expr in the field of $theta', (r) => {
    const a = ToNumberField(r.expr, r.theta);
    expectPair(asPair(a.value), pairFrom(r.value), 1e-14);
    expectPair(asPair(a.generator.value), pairFrom(r.theta_value), 1e-14);
    expect(trimmed(plain(a.coeffs))).toEqual(r.coeffs);
  });

  it.each(ref.minimal)('the field of $expr has its degree', (r) => {
    const a = ToNumberField(r.expr);
    expect(a.degree).toBe(r.coefficients.length - 1);
    expectPair(asPair(a.value), pairFrom(r.value), 1e-14);
  });

  it('gives one common field for a list', () => {
    const list = ToNumberField(['sqrt(2)', 'sqrt(3)', '1/2']);
    expect(list).toHaveLength(3);
    for (const a of list) expect(a.generator.poly).toEqual(list[0].generator.poly);
    expect(list[0].degree).toBe(4);
    // The coordinates give the squares 2 and 3 back.
    for (const [a, square] of [
      [list[0], 2],
      [list[1], 3],
    ] as const) {
      const t = asPair(a.generator.value)[0];
      const v = a.coeffs.reduce((s, c, k) => s + c.valueOf() * t ** k, 0);
      expect(v * v).toBeCloseTo(square, 12);
    }
  });

  it('reads Root objects, fractions and algebraic numbers', () => {
    const golden = algebraicNumber([-1, -1, 1], [0, 1]);
    expect(ToNumberField(golden).degree).toBe(2);
    expect(plain(ToNumberField(new Fraction(2n, 3n), 'sqrt(2)').coeffs)).toEqual(['2/3', '0']);
    expect(ToNumberField([])).toEqual([]);
  });

  it('rejects numbers that are not in the field or not algebraic', () => {
    expect(() => ToNumberField('sqrt(3)', 'sqrt(2)')).toThrow(RangeError);
    expect(() => ToNumberField('pi')).toThrow(RangeError);
    expect(() => ToNumberField(NaN)).toThrow(/finite/);
    expect(() => ToNumberField(wrongType<string>(null))).toThrow(TypeError);
  });
});

describe('minimalPolynomial', () => {
  // The numeric search of the earlier version missed degrees above 4 and mixed radicals.
  it.each(ref.minimal)('of $expr', (r) => {
    const text = minimalPolynomial(r.expr, 'x') ?? '';
    const want = r.coefficients;
    for (const x of [2, 3, -5]) {
      const value = want.reduce((s, c, k) => s + c * x ** k, 0);
      expect(asPair(text.replace(/\bx\b/g, `(${x})`))[0]).toBe(value);
    }
  });
});

describe('IsolatingInterval', () => {
  it.each(ref.real)('of $expr', (r) => {
    const value = Number(r.value);
    for (const width of [undefined, 0.01, 1e-12]) {
      const [lo, hi] = IsolatingInterval(r.expr, width) as readonly [Fraction, Fraction];
      expect(lo.valueOf()).toBeLessThanOrEqual(value);
      expect(hi.valueOf()).toBeGreaterThanOrEqual(value);
      expect(hi.sub(lo).valueOf()).toBeLessThanOrEqual(width ?? 1);
    }
  });

  it('is a point for a rational number and a rectangle for a complex one', () => {
    const [lo, hi] = IsolatingInterval('22/7') as readonly [Fraction, Fraction];
    expect([lo.toFraction(), hi.toFraction()]).toEqual(['22/7', '22/7']);
    const box = IsolatingInterval('Root([1, 1, 1], 2)', 1e-3);
    expect(isRectangle(box)).toBe(true);
    if (!isRectangle(box)) return;
    const [low, high] = box;
    expect(low[0].valueOf()).toBeLessThanOrEqual(-0.5);
    expect(high[0].valueOf()).toBeGreaterThanOrEqual(-0.5);
    expect(low[1].valueOf()).toBeLessThan(Math.sqrt(0.75));
    expect(high[1].valueOf()).toBeGreaterThan(Math.sqrt(0.75));
    expect(high[0].sub(low[0]).valueOf()).toBeLessThanOrEqual(1e-3);
  });

  it('separates close roots', () => {
    // (x^2 - 2)*(1000*x - 1414) is not irreducible, x^2 - 2*x + 1 - 1/10^8 has close roots
    const a = IsolatingInterval('1 + sqrt(1/10^8)') as readonly [Fraction, Fraction];
    expect(a[0].valueOf()).toBeGreaterThan(0);
    expect(() => IsolatingInterval('sqrt(2)', 0)).toThrow(RangeError);
    expect(() => IsolatingInterval('sqrt(2)', NaN)).toThrow(RangeError);
    expect(() => IsolatingInterval('e')).toThrow(RangeError);
  });
});

describe('RootApproximant', () => {
  it.each(ref.minimal.filter((r) => r.coefficients.length <= 7))('finds $expr', (r) => {
    const [re, im] = r.value;
    // The 53 bits of a double do not single out degree 5 with large coefficients below degree 8.
    const root = RootApproximant(im === 0 ? re : new Complex(re, im), 6);
    const lead = r.coefficients.at(-1) ?? 1;
    expect(root.poly.map((c) => c * Math.sign(lead))).toEqual(r.coefficients);
    expectPair(asPair(root.value), pairFrom(r.value), 1e-14);
  });

  it('uses the digits of decimal text', () => {
    // sqrt(2) + 3^(1/3) with 50 digits: SymPy gives x^6 - 6*x^4 - 6*x^3 + 12*x^2 - 36*x + 1
    const root = RootApproximant('2.8564631326805034311233270349898076669615411288763', 10);
    expect(root.poly).toEqual([1, -36, 12, -6, -6, 0, 1]);
    expect(RootApproximant(0).value).toBe(0);
    expect(RootApproximant(-0.75).poly).toEqual([3, 4]);
  });

  it('rejects invalid input', () => {
    expect(() => RootApproximant(NaN)).toThrow(RangeError);
    expect(() => RootApproximant(Infinity)).toThrow(RangeError);
    expect(() => RootApproximant('1.4x')).toThrow(TypeError);
    expect(() => RootApproximant(1.5, 0)).toThrow(RangeError);
  });
});

describe('QuadraticIrrationalQ', () => {
  it.each(ref.quadratic)('$expr is $result', (r) => {
    expect(QuadraticIrrationalQ(r.expr)).toBe(r.result);
  });
  it('is false for doubles and transcendental constants', () => {
    expect(QuadraticIrrationalQ(1.4142135623730951)).toBe(false);
    expect(QuadraticIrrationalQ(NaN)).toBe(false);
    expect(QuadraticIrrationalQ('pi')).toBe(false);
  });
});
