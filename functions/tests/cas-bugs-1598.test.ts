import { describe, expect, it } from 'vitest';
import { evaluate, integrate, limit, nintegrate, quad, series, solve } from '../src/index.js';
import oracle from './cas/calculus/cas-bugs-1598-ref.golden.json';

describe('CAS #1598 against SymPy ' + oracle.sympy, () => {
  it('retains poles, fractional powers and rational coefficients', () => {
    expect(series('1/sin(x)', 'x', 0, 4)).toBe('1/x + x/6 + 7*x^3/360');
    expect(series('sqrt(x)', 'x', 0, 3)).toBe('sqrt(x)');
    expect(series('sin(x)', 'x', 0, 4)).toBe('x - x^3/6');
    expect(series('1/(t-2)^2', 't', 2, 3)).toBe('1/(t - 2)^2');
    expect(series('1/x + x', 'x', 0, 3)).toBe('1/x + x');
    expect(series('1/sin(x) - 1/x', 'x', 0, 4)).toBe('x/6 + 7*x^3/360');
    expect(() => series('sqrt(x)/x', 'x', 0, 3)).toThrow(RangeError);
    expect(() => series('sqrt(x)+x', 'x', 0, 3)).toThrow(RangeError);
    expect(series('x^(1/3)', 'x', 0, 3)).toBe('x^(1/3)');
  });

  for (const [expr, expected] of Object.entries(oracle.series)) {
    it('expands ' + expr, () => {
      const actual = series(expr, 'x', 0, 4);
      for (const x of [0.2, 0.75, 1.4]) {
        expect(evaluate(actual, { x })).toBeCloseTo(Number(evaluate(expected, { x })), 12);
      }
    });
  }

  it.each([
    ['floor(x)', 1, 0, 1],
    ['ceil(x)', 1, 1, 2],
    ['round(x)', 0.5, 0, 1],
    ['sign(x)', 0, -1, 1],
    ['floor(2-x)', 1, 1, 0],
  ])('checks both sides of %s', (expr, point, left, right) => {
    expect(limit(expr, 'x', point)).toBeNaN();
    expect(limit(expr, 'x', point, 'left')).toBe(left);
    expect(limit(expr, 'x', point, 'right')).toBe(right);
  });

  for (const [expr, expected] of Object.entries(oracle.limits)) {
    it('takes the limit at infinity of ' + expr, () => {
      expect(limit(expr, 'x', Infinity)).toBe(expected);
    });
  }
  it('uses leading terms at negative infinity', () => {
    expect(limit('x^3/(x^2+1)', 'x', -Infinity)).toBe(-Infinity);
    expect(limit('(1+1/x)^x', 'x', -Infinity)).toBe(Math.E);
  });

  for (const [expr, expected] of Object.entries(oracle.roots)) {
    it('returns every distinct root of ' + expr, () => {
      const remaining = expected.slice();
      const roots = solve(expr, 'x');
      expect(roots).toHaveLength(expected.length);
      for (const root of roots) {
        if (typeof root === 'string') throw new TypeError('Expected a numeric root');
        const { re, im } = typeof root === 'number' ? { re: root, im: 0 } : root;
        const index = remaining.findIndex(([r, i]) => Math.hypot(r - re, i - im) < 1e-9);
        expect(index).toBeGreaterThanOrEqual(0);
        remaining.splice(index, 1);
        expect(Number(evaluate('abs(' + expr + ')', { x: root }))).toBeLessThan(1e-9);
      }
    });
  }
  it('counts repeated factors only once', () => {
    expect(solve('(x^2+1)^3', 'x')).toHaveLength(2);
    const repeated = solve('(x-1.1)^4', 'x');
    expect(repeated).toHaveLength(1);
    expect(repeated[0]).toBeCloseTo(1.1, 12);
    expect(solve('(x-1)^4', 'x')).toEqual([1]);
  });

  it('uses the symbolic integrator before returning an unevaluated integral', () => {
    expect(integrate('exp(2*x)', 'x')).toBe('exp(2 * x) / 2');
    // #1619 gives sin(x^2) a closed form with fresnelS; x^x has none
    expect(integrate('sin(x^2)', 'x')).toContain('fresnelS');
    expect(integrate('x^x', 'x')).toBe('integral(x^x, x)');
  });
  it('distinguishes integrable and divergent endpoint poles', () => {
    expect(integrate('1/sqrt(x)', 'x', 0, 1)).toBeCloseTo(2, 12);
    expect(integrate('1/sqrt(1-x)', 'x', 0, 1)).toBeCloseTo(2, 12);
    expect(integrate('x/sqrt(x-2)', 'x', 3, 2)).toBeCloseTo(-14 / 3, 12);
    expect(() => integrate('1/x', 'x', 0, 1)).toThrow(RangeError);
  });
  for (const [expr, expected] of Object.entries(oracle.integrals)) {
    it('integrates to infinity for ' + expr, () => {
      const f = (x: number) => Number(evaluate(expr, { x }));
      const result = quad(f, 0, Infinity);
      expect(result.converged).toBe(true);
      expect(result.value).toBeCloseTo(expected, 10);
      expect(nintegrate(f, 0, Infinity)).toBeCloseTo(expected, 10);
      expect(integrate(expr, 'x', Infinity, 0)).toBeCloseTo(-expected, 10);
    });
  }
  it('rejects non-finite estimates for divergent improper integrals', () => {
    const identity = (x: number) => x;
    expect(() => quad(identity, 0, Infinity)).toThrow(RangeError);
    expect(() => nintegrate(identity, 0, Infinity)).toThrow(RangeError);
  });

  it('maps left and two-sided infinite intervals and honors the panel budget', () => {
    expect(nintegrate(Math.exp, -Infinity, 0)).toBeCloseTo(1, 11);
    const f = (x: number) => Math.exp(-x * x);
    expect(nintegrate(f, -Infinity, Infinity)).toBeCloseTo(Math.sqrt(Math.PI), 11);
    expect(quad(f, -Infinity, Infinity, { maxPanels: 1 }).converged).toBe(false);
    expect(() => nintegrate(f, NaN, Infinity)).toThrow(/a limit is NaN/);
  });
});
