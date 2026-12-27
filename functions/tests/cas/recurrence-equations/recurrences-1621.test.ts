/**
 * Issue #1621: recurrences (rows 10, 24, 26). Sequences come from exact iteration with Python
 * fractions, growth values from mpmath 1.3.0 (`recurrences-1621-ref.py` writes
 * `recurrences-1621-ref.json`).
 */
import { describe, expect, it } from 'vitest';
import {
  AsymptoticRSolveValue,
  RecurrenceTable,
  solveRecurrence,
} from '../../../../cas/src/domain/index.js';
import { expectPair, pairOf } from '../exact-text.js';
import ref from './recurrences-1621-ref.json' with { type: 'json' };

describe('RecurrenceTable and solveRecurrence (rows 24 and 26)', () => {
  it.each(ref.sequences)('$eq', ({ eq, first, start, values }) => {
    const problem = [eq, ...start.map((v, k) => `a(${first + k}) = ${v}`)];
    const last = first + values.length - 1;
    expect(RecurrenceTable(problem, 'a', ['n', first, last], { exact: true })).toEqual(values);
    const numbers = RecurrenceTable(problem, 'a', ['n', first, last]) as number[];
    const { expression, constants } = solveRecurrence(problem, 'a');
    expect(constants).toEqual([]);
    values.forEach((v, k) => {
      const want = pairOf(v);
      expectPair([numbers[k], 0], want, 1e-13);
      expectPair(
        pairOf(expression, { n: first + k }),
        want,
        1e-12,
        `${expression} at ${first + k}`
      );
    });
  });

  it('a nonlinear recurrence, exact and as numbers', () => {
    const problem = ['a(n+1) = (a(n) + 2/a(n))/2', 'a(0) = 1'];
    expect(RecurrenceTable(problem, 'a', ['n', 0, 5], { exact: true })).toEqual(ref.newton);
    const numbers = RecurrenceTable(problem, 'a', ['n', 0, 7]) as number[];
    expect(numbers[7]).toBeCloseTo(Math.SQRT2, 15);
  });

  it('a system gives one list per sequence', () => {
    const problem = ['x(n+1) = x(n) + y(n)', 'y(n+1) = x(n)', 'x(0) = 1', 'y(0) = 0'];
    expect(RecurrenceTable(problem, ['x', 'y'], ['n', 0, 6])).toEqual([
      [1, 1, 2, 3, 5, 8, 13],
      [0, 1, 1, 2, 3, 5, 8],
    ]);
  });

  it('general solutions keep constants and parameters', () => {
    const { expression, constants } = solveRecurrence('a(n+2) = 5*a(n+1) - 6*a(n)', 'a');
    expect(constants).toEqual(['C1', 'C2']);
    const at = (n: number): number => pairOf(expression, { n, C1: 1.5, C2: -0.7 })[0];
    for (const n of [0, 1, 4]) expect(at(n + 2) - 5 * at(n + 1) + 6 * at(n)).toBeCloseTo(0, 9);
    const p = { r: 1.4, b: 0.3, c: 2 };
    const first = solveRecurrence(['a(n+1) = r*a(n) + b', 'a(0) = c'], 'a').expression;
    let a = p.c;
    for (let n = 0; n < 8; n++) {
      expectPair(pairOf(first, { ...p, n }), [a, 0], 1e-12);
      a = p.r * a + p.b;
    }
  });

  it('wrong input', () => {
    expect(() => RecurrenceTable(['a(n+1) = n*a(n)'], 'a', ['n', 0, 3])).toThrow(RangeError);
    expect(() => RecurrenceTable('a(n) = 1', 'a', ['n', 0.5, 3])).toThrow();
    expect(() => solveRecurrence('a(n+1) = a(n)^2 + 1', 'a')).toThrow(RangeError);
    expect(() => solveRecurrence('a(n+1) = a(n) + 1/n', 'a')).toThrow(RangeError);
  });
});

describe('AsymptoticRSolveValue (row 10)', () => {
  it.each(ref.growth)('$eq', ({ eq, constant, order, points, log }) => {
    const text = AsymptoticRSolveValue(eq, 'a', ['n', Infinity, order]);
    const other = constant === 'C1' ? 'C2' : 'C1';
    // log|a(n)| - log|expansion(n)| tends to the log of the constant: the difference between two
    // values of n is the error of the expansion. n^((-order - 1)*r) with r = 1 or 1/2.
    const gap = points.map((n, k) => {
      // gamma(n) overflows from n = 171, so sqrt(gamma(n)) is read as exp(lgamma(n)/2).
      const safe = text.replace(/sqrt\(gamma\(n\)\)/g, 'g');
      const lg = Math.log(Number(pairOf('gamma(n)', { n: Math.min(n, 170) })[0]));
      const v = pairOf(safe, { n, [constant]: 1, [other]: 0, g: Math.exp(lg / 2) })[0];
      return log[k] - Math.log(Math.abs(v));
    });
    const step = eq.includes('(n+1)*a(n)') ? 0.5 : 1;
    expect(Math.abs(gap[1] - gap[0])).toBeLessThan(40 * points[0] ** (-step * (order + 1)));
    expect(Number.isFinite(gap[0])).toBe(true);
  });

  it('constant coefficients and hypergeometric terms are exact', () => {
    const fib = AsymptoticRSolveValue('a(n+2) = a(n+1) + a(n)', 'a', ['n', Infinity, 2]);
    const at = (n: number): number => pairOf(fib, { n, C1: 0.4, C2: 1.1 })[0];
    for (const n of [3, 10]) expectPair([at(n + 2), 0], [at(n + 1) + at(n), 0], 1e-13);
    expect(AsymptoticRSolveValue('a(n+1) = n*a(n)', 'a', ['n', Infinity, 2])).toBe('C1*gamma(n)');
  });

  it('wrong input and solutions with logarithms', () => {
    expect(() =>
      AsymptoticRSolveValue('(n+2)*a(n+2) = (2*n+3)*a(n+1) - (n+1)*a(n)', 'a', ['n', Infinity, 2])
    ).toThrow(/log/);
    expect(() => AsymptoticRSolveValue('a(n+1) = 2*a(n)', 'a', ['n', 0, 2])).toThrow(RangeError);
    expect(() => AsymptoticRSolveValue('a(n+1) = a(n)^2', 'a', ['n', Infinity, 2])).toThrow(
      RangeError
    );
  });
});
