/**
 * Issue #1620: exact series (rows 1, 5, 7, 8, 9, 12, 13, 23, 57) against SymPy 1.14.0
 * (`series-1620-ref.py` writes `series-1620-ref.json`).
 */
import { describe, expect, it } from 'vitest';
import {
  BigO,
  ComposeSeries,
  InverseSeries,
  Series,
  SeriesCoefficient,
  SeriesData,
  SeriesNormal,
  series,
  seriesCoefficient,
  taylor,
} from '../../../../cas/src/domain/index.js';
import { expectPair, pairOf, wrongType } from '../exact-text.js';
import ref from './series-1620-ref.json' with { type: 'json' };

const center = (x0: string): string | number => (x0 === 'Infinity' ? Infinity : x0);

describe('Series and series with exact coefficients (rows 1 and 7)', () => {
  it.each(ref.series)('$f at $x0 to order $n', ({ f, x0, n, at, values }) => {
    const s = Series(f, ['x', center(x0), n]);
    const old = series(f, 'x', center(x0) as number, n, { exact: true });
    at.forEach((x, k) => {
      // gamma(x) has EulerGamma and pi in its coefficients, so the tolerance is relative rounding.
      expectPair(pairOf(SeriesNormal(s), { x, a: ref.a }), [values[k], 0], 1e-12, s.toString());
      expectPair(pairOf(old, { x, a: ref.a }), [values[k], 0], 1e-12, old);
    });
  });

  it('the default text form of series does not change', () => {
    expect(series('exp(x)', 'x', 0, 3)).toBe('1 + x + x^2/2 + x^3/6');
    expect(taylor('exp(x)', 'x', 0, 2)).toBe(taylor('exp(x)', 'x', 0, 2, { exact: false }));
  });

  it('the printed form names the error term', () => {
    expect(Series('1/sin(x)', ['x', 0, 3]).toString()).toBe('1/x + x/6 + 7*x^3/360 + O(x^4)');
    expect(Series('sin(x)', ['x', 'pi', 1]).toString()).toContain('O((x - pi)^2)');
    expect(Series('sqrt(1 + 1/x)', ['x', Infinity, 1]).toString()).toContain('O(');
  });

  it('two variables: the value of the double series', () => {
    const text = SeriesNormal(
      Series('exp(x*y)*cos(y)', [
        ['x', 0, 2],
        ['y', 0, 3],
      ])
    );
    // exp(x*y)*cos(y) to x^2 and y^3, by hand: 1 + xy + x^2y^2/2 - y^2/2 - x*y^3/2
    const [x, y] = [0.3, 0.7];
    const want = 1 + x * y + (x * x * y * y) / 2 - (y * y) / 2 - (x * y ** 3) / 2;
    expect(pairOf(text, { x, y })[0]).toBeCloseTo(want, 14);
  });

  it('assumptions about a parameter (row 12)', () => {
    // sqrt(a^2 + x) = a + x/(2*a) + ... only for a > 0
    const s = Series('sqrt(a^2 + x)', ['x', 0, 1], { assumptions: 'a > 0' });
    expect(pairOf(s.normal(), { a: 3, x: 0.6 })[0]).toBeCloseTo(3.1, 14);
  });

  it('wrong input and an essential singularity', () => {
    expect(() => Series('exp(1/x)', ['x', 0, 3])).toThrow(RangeError);
    expect(() => Series('x', ['x', 0, 1.5])).toThrow(RangeError);
    expect(() => Series('x', ['x', NaN, 2])).toThrow();
    expect(() => Series('x', wrongType<[string, number, number]>([]))).toThrow(TypeError);
  });
});

describe('coefficients, SeriesData arithmetic and the normal form (rows 5, 8, 9, 57)', () => {
  it.each(ref.coefficients)('$f: power $power', ({ f, power, value }) => {
    expect(SeriesCoefficient(f, ['x', 0, power])).toBe(value);
    if (power >= 0 && !f.startsWith('1/sin')) {
      expect(seriesCoefficient(f, 'x', 0, power, { exact: true })).toBe(value);
    }
  });

  it('taylor with exact coefficients', () => {
    expect(taylor('exp(x)', 'x', 0, 3, { exact: true })).toBe('1 + x + x^2/2 + x^3/6');
    expect(taylor('sin(x)', 'x', 'pi/2', 2, { exact: true })).toBe('1 - (x - pi/2)^2/2');
  });

  it('SeriesData: construct, add, multiply and power', () => {
    const s = new SeriesData('x', 0, [1, 1, '1/2'], 0, 3);
    expect(s.toString()).toBe('1 + x + x^2/2 + O(x^3)');
    expect(s.coefficient(2)).toBe('1/2');
    expect(s.add('x^2').toString()).toBe('1 + x + 3*x^2/2 + O(x^3)');
    expect(s.multiply(s).toString()).toBe('1 + 2*x + 2*x^2 + O(x^3)');
    expect(s.pow(-1).toString()).toBe('1 - x + x^2/2 + O(x^3)');
    const root = Series('x + x^2', ['x', 0, 3]).pow('1/2');
    expectPair(pairOf(root.normal(), { x: 0.01 }), [Math.sqrt(0.0101), 0], 1e-7);
  });

  it('BigO sets the order of an expression', () => {
    expect(BigO('x', 3).toString()).toBe('O(x^3)');
    expect(BigO('x', 3).add('exp(x)').toString()).toBe(Series('exp(x)', ['x', 0, 2]).toString());
    expect(() => BigO('x', NaN)).toThrow();
  });
});

describe('ComposeSeries and InverseSeries (rows 13 and 23)', () => {
  it.each(ref.compose)('$f after $g', ({ f, g, n, c }) => {
    const s = ComposeSeries(Series(f, ['x', 0, n]), Series(g, ['x', 0, n]));
    expect(c.map((_, k) => s.coefficient(k))).toEqual(c);
  });

  it.each(ref.inverse)('inverse of $f', ({ f, n, c }) => {
    const s = InverseSeries(Series(f, ['x', 0, n]), 'y');
    expect(s.variable).toBe('y');
    expect(c.map((_, k) => s.coefficient(k))).toEqual(c);
  });

  it('a square has a branch in half powers, and centers must match', () => {
    // y = 1 - cos(x): x = sqrt(2*y) + ...
    const s = InverseSeries(Series('1 - cos(x)', ['x', 0, 6]), 'y');
    const y = 1e-4;
    expect(Math.abs(pairOf(s.normal(), { y })[0] - Math.acos(1 - y))).toBeLessThan(1e-9);
    expect(() =>
      ComposeSeries(Series('exp(x)', ['x', 0, 3]), Series('cos(x)', ['x', 0, 3]))
    ).toThrow(RangeError);
    expect(() => InverseSeries(Series('5', ['x', 0, 3]))).toThrow(RangeError);
  });
});
