/**
 * Issue #1619 rows 20, 21, 30-38, 40: limits superior and inferior, order relations and
 * asymptotic expansions.
 *
 * Oracle: mpmath and SciPy values at a large parameter (`../calculus/calculus-1619-ref.py`). An
 * expansion with one term more must also be closer to the reference, or stay at rounding level.
 */
import { describe, expect, it } from 'vitest';
import {
  AsymptoticEqual,
  AsymptoticEquivalent,
  AsymptoticExpectation,
  AsymptoticGreater,
  AsymptoticGreaterEqual,
  AsymptoticIntegrate,
  AsymptoticLess,
  AsymptoticLessEqual,
  AsymptoticProbability,
  DiscreteAsymptotic,
  MaxLimit,
  MinLimit,
} from '../../../src/index.js';
import ref from '../calculus/calculus-1619-ref.json';
import { valueOf } from '../calculus/ref-1619.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

/** The JSON gives the distributions as plain arrays, so the calls go through `invokeRuntime`. */
function text(v: unknown): string {
  if (typeof v !== 'string') throw new TypeError('not a text');
  return v;
}

/** Check the expansions with 1 term and with `terms` terms against the exact value. */
function converges(
  expand: (terms: number) => string,
  name: string,
  n: number,
  terms: number,
  value: number,
  rel: number
): void {
  const at = { [name]: n };
  const gap = (k: number): number => Math.abs(valueOf(expand(k), at) / value - 1);
  const [first, last] = [gap(1), gap(terms)];
  expect(last).toBeLessThanOrEqual(rel);
  expect(last).toBeLessThanOrEqual(Math.max(first, 1e-12));
}

describe('MaxLimit and MinLimit', () => {
  it.each([
    ['sin(x)', 'Infinity', 1, -1],
    ['sin(x)^2 + 3', 'Infinity', 4, 3],
    ['sin(x) + cos(x)', 'Infinity', Math.SQRT2, -Math.SQRT2],
    ['x*sin(x)', 'Infinity', Infinity, -Infinity],
    ['(x + 1)/x', 'Infinity', 1, 1],
    ['sin(x)/x', 'Infinity', 0, 0],
    ['abs(x)/x', 0, 1, -1],
    ['sin(1/x) + cos(1/x)', 0, Math.SQRT2, -Math.SQRT2],
  ])('%s at %s', (f, to, hi, lo) => {
    expect(valueOf(MaxLimit(f, 'x', to))).toBeCloseTo(hi, 12);
    expect(valueOf(MinLimit(f, 'x', to))).toBeCloseTo(lo, 12);
  });
  it('takes one side', () => {
    expect(MaxLimit('abs(x)/x', 'x', 0, { direction: 'FromBelow' })).toBe('-1');
    expect(MinLimit('1/x', 'x', 0, { direction: 'FromAbove' })).toBe('Infinity');
  });
});

describe('order relations', () => {
  // The relations of f to g for x to Infinity: [f, g, f = o(g), f = O(g), f = Theta(g), f ~ g]
  it.each([
    ['log(x)', 'x^0.01', true, true, false, false],
    ['x^100', 'exp(x)', true, true, false, false],
    ['3*x^2 + x', 'x^2', false, true, true, false],
    ['x^2 + x', 'x^2', false, true, true, true],
    ['(2 + sin(x))*x', 'x', false, true, true, false],
    ['x*sin(x)', 'x', false, true, false, false],
    ['exp(x)', 'x', false, false, false, false],
    ['factorial(x)', 'sqrt(2*pi*x)*(x/e)^x', false, true, true, true],
    ['factorial(x)', 'x^x', true, true, false, false],
  ])('%s against %s', (f, g, o, O, theta, equiv) => {
    expect(AsymptoticLess(f, g, 'x')).toBe(o);
    expect(AsymptoticGreater(g, f, 'x')).toBe(o);
    expect(AsymptoticLessEqual(f, g, 'x')).toBe(O);
    expect(AsymptoticGreaterEqual(g, f, 'x')).toBe(O);
    expect(AsymptoticEqual(f, g, 'x')).toBe(theta);
    expect(AsymptoticEquivalent(f, g, 'x')).toBe(equiv);
  });
  it('at a finite point', () => {
    expect(AsymptoticEquivalent('sin(x)', 'x', 'x', 0)).toBe(true);
    expect(AsymptoticLess('x^2', 'x', 'x', 0)).toBe(true);
    expect(AsymptoticLess('x^2', 'x', 'x')).toBe(false);
  });
  it('rejects wrong input', () => {
    expect(() => AsymptoticLess(NaN, 'x', 'x')).toThrow(TypeError);
    expect(() => AsymptoticLess('x', 'x', '')).toThrow(TypeError);
  });
});

describe('expansions against exact values', () => {
  it.each(ref.laplace)('AsymptoticIntegrate $f', ({ f, range, s, terms, value }) => {
    const [t, a, b] = range as [string, string | number, string | number];
    // The omitted term is about terms! / s^terms: 24/50^4 = 4e-6 for the first integral
    converges(
      (k) => AsymptoticIntegrate(f, [t, a, b], 's', 'Infinity', { terms: k }),
      's',
      s,
      terms,
      value,
      2e-5
    );
  });
  it.each(ref.expectation)('AsymptoticExpectation $f of $d', ({ f, d, n, terms, value }) => {
    converges(
      (k) => text(invokeRuntime(AsymptoticExpectation, f, 'x', d, 'm', 'Infinity', { terms: k })),
      'm',
      n,
      terms,
      value,
      1e-6
    );
  });
  it.each(ref.probability)('AsymptoticProbability $e of $d', ({ e, d, n, terms, value }) => {
    converges(
      (k) => text(invokeRuntime(AsymptoticProbability, e, 'x', d, 'm', 'Infinity', { terms: k })),
      'm',
      n,
      terms,
      value,
      1e-5
    );
  });
  it.each(ref.discrete)('DiscreteAsymptotic $f', ({ f, n, terms, value }) => {
    converges((k) => DiscreteAsymptotic(f, 'n', { terms: k }), 'n', n, terms, value, 1e-6);
  });
  it('gives the texts of the documentation', () => {
    expect(
      AsymptoticIntegrate('exp(-s*t)/(1 + t)', ['t', 0, 'Infinity'], 's', 'Infinity', { terms: 3 })
    ).toBe('1 / s - 1 / s^2 + 2 / s^3');
    expect(DiscreteAsymptotic('binomial(2*n, n)', 'n')).toBe('2^(2 * n) / (sqrt(pi) * sqrt(n))');
  });
});
