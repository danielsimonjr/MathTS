/**
 * #1622: difference operators, linear recurrences, generating functions of lists and recurrence
 * solutions against SymPy and exact integers (`recurrences-1622-ref.py`).
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  DifferenceDelta,
  DifferenceQuotient,
  DifferenceRootReduce,
  FindGeneratingFunction,
  FindLinearRecurrence,
  LinearRecurrence,
  NoClosedFormError,
  RSolveValue,
} from '../../../src/index.js';
import { valueAt } from '../integral-transforms/reference-cases.js';

interface Sampled<A> {
  args: A;
  values: number[];
}

const ref = JSON.parse(
  readFileSync(new URL('./recurrences-1622-ref.json', import.meta.url), 'utf8')
) as {
  versions: Record<string, string>;
  points: Array<Record<string, number>>;
  deltas: Array<Sampled<[string, string, number, number | string]>>;
  quotients: Array<Sampled<[string, string, number | string, number]>>;
  find: Array<{ expr: string; terms: string[]; coeffs: number[] }>;
  terms: Array<{ kernel: number[]; init: number[]; terms: string[] }>;
  generating: Array<{ expr: string; terms: string[]; x: number[]; values: number[] }>;
  reduce: Array<{ expr: string; terms: string[] }>;
  solutions: Array<{ equations: string[]; values: number[] }>;
};

/** Assert that a text has a value, with a relative tolerance. */
function expectValue(text: string, at: Record<string, number>, value: number): void {
  const [re, im] = valueAt(text, at);
  const size = Math.max(1, Math.abs(value));
  expect(Math.hypot(re - value, im) / size, `${text} at ${JSON.stringify(at)}`).toBeLessThan(1e-12);
}

const fraction = (text: string): number => {
  const [p, q = '1'] = text.split('/');
  return Number(p) / Number(q);
};

describe('#1622 difference operators', () => {
  it.each(ref.deltas)('DifferenceDelta($args)', ({ args, values }) => {
    const text = DifferenceDelta(...args);
    ref.points.forEach((at, i) => expectValue(text, at, values[i]));
  });

  it.each(ref.quotients)('DifferenceQuotient($args)', ({ args, values }) => {
    const text = DifferenceQuotient(...args);
    ref.points.forEach((at, i) => expectValue(text, at, values[i]));
  });

  it('prints a polynomial difference expanded and keeps an unknown function', () => {
    expect(DifferenceDelta('n^2', 'n')).toBe('2*n + 1');
    expect(DifferenceDelta('f(n)', 'n')).toBe('f(n + 1) - f(n)');
    expect(DifferenceQuotient('x^2', 'x')).toBe('2*x + h');
  });

  it('checks its arguments', () => {
    expect(() => DifferenceDelta('n', 'n', -1)).toThrow(RangeError);
    expect(() => DifferenceDelta('n', 'n', 1.5)).toThrow(RangeError);
    expect(() => DifferenceDelta('n', 'n', 1, NaN)).toThrow(RangeError);
    expect(DifferenceDelta('n^2', 'n', 1, 0)).toBe('0');
    expect(() => DifferenceDelta('n', 'i')).toThrow(RangeError);
    expect(() => DifferenceQuotient('x^2', 'x', 0)).toThrow(RangeError);
    expect(() => Reflect.apply(DifferenceQuotient, undefined, [null, 'x'])).toThrow(TypeError);
  });
});

describe('#1622 linear recurrences of lists', () => {
  it.each(ref.find)('FindLinearRecurrence of $expr', ({ terms, coeffs }) => {
    const found = FindLinearRecurrence(terms);
    expect(found).toEqual(coeffs);
    // The recurrence with the first terms gives the list back.
    const numbers = terms.map(fraction);
    expect(LinearRecurrence(coeffs, numbers.slice(0, coeffs.length), numbers.length)).toEqual(
      numbers
    );
  });

  it.each(ref.terms)('LinearRecurrence($kernel, $init) in big integers', (c) => {
    const kernel = c.kernel.map(BigInt);
    const init = c.init.map(BigInt);
    const last = c.terms.length;
    const exact = c.terms.map(BigInt);
    expect(LinearRecurrence(kernel, init, last)).toEqual(exact);
    expect(LinearRecurrence(kernel, init, [last - 2, last])).toEqual(exact.slice(-3));
    const safe = exact.filter((v) => v >= -(2n ** 53n) && v <= 2n ** 53n).length;
    const numbers = exact.slice(0, safe).map(Number);
    expect(LinearRecurrence(c.kernel, c.init, safe)).toEqual(numbers);
  });

  it('finds no recurrence in a list without redundancy', () => {
    expect(FindLinearRecurrence([2, 3, 5, 7, 11, 13, 17, 19])).toBeNull();
    expect(FindLinearRecurrence([1, 1, 2, 3, 5, 8, 13], 1)).toBeNull();
    expect(FindLinearRecurrence([0, 0, 0, 0])).toEqual([]);
  });

  it('checks its arguments', () => {
    expect(() => FindLinearRecurrence([])).toThrow(RangeError);
    expect(() => FindLinearRecurrence([1, NaN, 2])).toThrow(RangeError);
    expect(() => FindLinearRecurrence([1, Infinity, 2])).toThrow(RangeError);
    expect(() => FindLinearRecurrence([1, 2, 3], 0)).toThrow(RangeError);
    expect(() => Reflect.apply(FindLinearRecurrence, undefined, ['x'])).toThrow(TypeError);
    expect(() => LinearRecurrence([1, 1], [1], 3)).toThrow(RangeError);
    expect(() => LinearRecurrence([], [], 3)).toThrow(RangeError);
    expect(() => LinearRecurrence([1], [1], -1)).toThrow(RangeError);
    expect(() => Reflect.apply(LinearRecurrence, undefined, [['a'], [1], 3])).toThrow(TypeError);
    expect(LinearRecurrence([1, 1], [1, 1], 0)).toEqual([]);
  });
});

describe('#1622 FindGeneratingFunction', () => {
  it.each(ref.generating)('finds $expr', ({ terms, x, values }) => {
    const text = FindGeneratingFunction(terms, 'x');
    if (text === null) throw new Error('no generating function');
    x.forEach((at, i) => expectValue(text, { x: at }, values[i]));
  });

  it('prints the known names', () => {
    const cosine = ['1', '0', '-1/2', '0', '1/24', '0', '-1/720', '0', '1/40320', '0'];
    expect(FindGeneratingFunction(cosine, 'x')).toBe('cos(x)');
    expect(FindGeneratingFunction([1, 1, 2, 3, 5, 8, 13], 'x')).toBe('1/(1 - x^2 - x)');
  });

  it('returns null without a pattern and checks its arguments', () => {
    expect(FindGeneratingFunction([2, 3, 5, 7, 11, 13, 17, 19], 'x')).toBeNull();
    // Every list of six entries has a recurrence of order 3, which proves nothing.
    expect(FindGeneratingFunction([3, 1, 4, 1, 5, 9], 'x')).toBeNull();
    expect(() => FindGeneratingFunction([], 'x')).toThrow(RangeError);
    expect(() => Reflect.apply(FindGeneratingFunction, undefined, [[1, 2, 3], 3])).toThrow(
      TypeError
    );
  });
});

describe('#1622 DifferenceRootReduce', () => {
  it.each(ref.reduce)('the recurrence of $expr holds for the exact terms', ({ expr, terms }) => {
    const { coeffs, initial, startIndex } = DifferenceRootReduce(expr, 'n');
    const exact = terms.map(fraction);
    expect(coeffs.length).toBe(initial.length + 1);
    initial.forEach((v, i) =>
      expect(Math.abs(v - exact[startIndex + i])).toBeLessThan(1e-14 * Math.max(1, Math.abs(v)))
    );
    for (let n = startIndex; n + initial.length < exact.length; n++) {
      const parts = coeffs.map((c, j) => c.reduceRight((sum, v) => sum * n + v, 0) * exact[n + j]);
      const size = Math.max(1, ...parts.map(Math.abs));
      expect(Math.abs(parts.reduce((p, q) => p + q, 0)) / size).toBeLessThan(1e-13);
    }
  });

  it('rejects a sequence without a rule and a wrong type', () => {
    expect(() => DifferenceRootReduce('sqrt(n)', 'n')).toThrow(NoClosedFormError);
    expect(() => Reflect.apply(DifferenceRootReduce, undefined, [null, 'n'])).toThrow(TypeError);
  });
});

describe('#1622 RSolveValue', () => {
  it.each(ref.solutions)('$equations', ({ equations, values }) => {
    const general = RSolveValue(equations, 'y(n)', 'n');
    const next = RSolveValue(equations, 'y(n+1) - y(n)', 'n');
    values.forEach((v, n) => {
      expectValue(general, { n }, v);
      expectValue(RSolveValue(equations, `y(${n})`, 'n'), {}, v);
      if (n + 1 < values.length) expectValue(next, { n }, values[n + 1] - v);
    });
  });

  it('keeps free constants and checks its arguments', () => {
    expect(RSolveValue('y(n+1) = 2*y(n)', 'y(n)')).toMatch(/C1/);
    expect(() => RSolveValue('y(n+1) = 2*y(n)', 'z(n)')).toThrow(RangeError);
    expect(() => Reflect.apply(RSolveValue, undefined, [3, 'y(n)'])).toThrow(TypeError);
    expect(() => Reflect.apply(RSolveValue, undefined, ['y(n+1) = 2*y(n)', 3])).toThrow(TypeError);
  });
});
