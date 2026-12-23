/**
 * #1622: asymptotic sums and products against exact values of mpmath, and convergence against
 * SymPy (`asymptotics-1622-ref.py`). An expansion of order `m` must have an error that falls
 * faster than `n^(-m)`, which two values of `n` measure.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  AsymptoticProduct,
  AsymptoticSum,
  NoClosedFormError,
  SumConvergence,
  asymptotic,
} from '../../../src/index.js';
import { valueAt } from '../integral-transforms/reference-cases.js';

type Finite = [expr: string, start: number, values: string[]];

const ref = JSON.parse(
  readFileSync(new URL('./asymptotics-1622-ref.json', import.meta.url), 'utf8')
) as {
  versions: Record<string, string>;
  n: [number, number];
  productN: [number, number];
  sums: Finite[];
  tails: Array<[string, string[]]>;
  products: Finite[];
  convergence: Array<{ expr: string; converges: boolean; engine: string }>;
};
const ORDERS = [1, 2, 3, 4];

/** Assert that the errors fall faster than `n^(-order)`, or are at the rounding level. */
function expectOrder(errors: number[], scale: number[], n: [number, number], order: number): void {
  const [near, far] = errors.map(Math.abs);
  if (far < 1e-12 * Math.max(1, Math.abs(scale[1]))) return;
  expect(near / far).toBeGreaterThan((n[1] / n[0]) ** (order + 0.4));
}

describe('#1622 AsymptoticSum and AsymptoticProduct', () => {
  it.each(ref.sums)('sum of %s from %d to n', (expr, start, values) => {
    for (const order of ORDERS) {
      const text = AsymptoticSum(expr, 'k', start, 'n', 'n', order);
      const exact = values.map(Number);
      const errors = ref.n.map((n, i) => valueAt(text, { n })[0] - exact[i]);
      expectOrder(errors, exact, ref.n, order);
    }
  });

  it.each(ref.tails)('tail of %s from n', (expr, values) => {
    for (const order of ORDERS) {
      const text = AsymptoticSum(expr, 'k', 'n', Infinity, 'n', order);
      const exact = values.map(Number);
      const errors = ref.n.map((n, i) => valueAt(text, { n })[0] - exact[i]);
      expectOrder(errors, exact, ref.n, order);
    }
  });

  it.each(ref.products)('product of %s from %d to n', (expr, start, logs) => {
    for (const order of ORDERS) {
      const text = AsymptoticProduct(expr, 'k', start, 'n', 'n', order);
      // The logarithm of the ratio is the relative error.
      const errors = ref.productN.map(
        (n, i) => Math.log(valueAt(text, { n })[0]) - Number(logs[i])
      );
      expectOrder(errors, logs.map(Number), ref.productN, order);
    }
  });

  it('prints exact constants', () => {
    expect(AsymptoticSum('1/k', 'k', 1, 'n', 'n', 2)).toBe(
      'eulerGamma + log(n) + 1/(2*n) - 1/(12*n^2)'
    );
    expect(AsymptoticSum('k', 'k', 1, 'n', 'n')).toBe('n^2/2 + n/2');
    expect(AsymptoticProduct('1 + 1/k', 'k', 1, 'n', 'n')).toBe('n + 1');
  });

  it('rejects what it cannot expand', () => {
    expect(() => AsymptoticSum('sin(k^2)', 'k', 1, 'n', 'n')).toThrow(NoClosedFormError);
    expect(() => AsymptoticSum('k', 'k', 1, 'n', 'n', -1)).toThrow(RangeError);
    expect(() => AsymptoticSum('k', 'k', 1, 1.5, 'n')).toThrow(RangeError);
    expect(() => Reflect.apply(AsymptoticSum, undefined, [null, 'k', 1, 'n', 'n'])).toThrow(
      TypeError
    );
  });

  it('gives `asymptotic` an exact leading term', () => {
    expect(asymptotic('x^2 + x', 'x')).toEqual({ leadingTerm: '1*x^2', order: 2, coefficient: 1 });
    expect(asymptotic('sqrt(4*x + 1)', 'x').coefficient).toBe(2);
  });
});

describe('#1622 SumConvergence', () => {
  it.each(ref.convergence)('$expr: $converges ($engine)', ({ expr, converges }) => {
    expect(SumConvergence(expr, 'n')).toBe(converges);
  });

  it('gives the condition on a parameter', () => {
    expect(SumConvergence('x^n', 'n')).toBe('abs(x) < 1');
    expect(SumConvergence('x^n/n^2', 'n')).toBe('abs(x) <= 1');
    expect(SumConvergence('x^n/factorial(n)', 'n')).toBe(true);
    expect(SumConvergence('1/n^s', 'n')).toBe('s > 1');
  });

  it('rejects a term outside its rules and a wrong type', () => {
    expect(() => SumConvergence('sin(n^2)', 'n')).toThrow(NoClosedFormError);
    expect(() => SumConvergence('1/n', '2n')).toThrow(RangeError);
    expect(() => Reflect.apply(SumConvergence, undefined, [1, 2])).toThrow(TypeError);
  });
});
