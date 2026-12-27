/**
 * Issue #1625, rows 39-44, 53 and 75: the Mathcad symbolic keywords `cauchy`, `confrac`, `decomp`,
 * `explicit`, `rectangular`, `rewrite`, `numer` and `denom`. Fractions, complex values, continued
 * fractions and Taylor coefficients come from SymPy 1.14.0, principal values from mpmath 1.3.0
 * (`expression-forms-1625-ref.py` writes `expression-forms-1625-ref.json`). The oracle of `decomp`
 * is the substitution back, and that of `explicit` the value of the expression.
 */
import { describe, expect, it } from 'vitest';
import {
  confrac,
  decomp,
  denom,
  explicit,
  numer,
  rectangular,
  symbolicPrincipalValue,
} from '../../../../cas/src/domain/index.js';
import { type RewriteTarget, rewrite } from '../../../src/typed/algebra/rewrite.js';
import { expectPair, pairFrom, pairOf } from '../exact-text.js';
import ref from './expression-forms-1625-ref.json' with { type: 'json' };

const expectSame = (got: string, want: string): void => {
  for (const point of [
    { x: 1.7, y: 0.6 },
    { x: -2.3, y: 1.1 },
  ]) {
    expectPair(pairOf(got, point), pairOf(want, point), 1e-13, `${got} / ${want}`);
  }
};

describe('numer and denom', () => {
  it.each(ref.fractions)('of $expr', (r) => {
    expectSame(`(${numer(r.expr)})/(${denom(r.expr)})`, r.expr);
    // SymPy can leave a number in the numerator, such as (x + 1)/2: compare the products.
    expectSame(`(${numer(r.expr)})*(${r.denom})`, `(${denom(r.expr)})*(${r.numer})`);
    expect(`${numer(r.expr)} ${denom(r.expr)}`).not.toMatch(/\d\/|\/\d/);
  });
  it('reads a decimal exactly and rejects numbers that are not finite', () => {
    expect([numer('0.75'), denom(0.75)]).toEqual(['3', '4']);
    expect(() => numer(NaN)).toThrow(TypeError);
    expect(() => denom(Infinity)).toThrow(TypeError);
    expect(() => denom('')).toThrow(TypeError);
  });
});

describe('rectangular', () => {
  it.each(ref.rectangular)('$expr', (r) => {
    const text = rectangular(r.expr);
    expectPair(pairOf(text, ref.point), pairFrom(r.value), 1e-14, text);
    // The unit occurs as a factor of a term only, not in a function or a denominator.
    expect(text).not.toMatch(/\([^()]*\bi\b[^()]*\)/);
  });
  it('rejects a function without a rule', () => {
    expect(() => rectangular('gamma(x + i*y)')).toThrow(RangeError);
  });
});

describe('confrac', () => {
  it.each(ref.regular)('of $expr', (r) => {
    expect(confrac(r.expr, { terms: r.terms }).denominators.map(Number)).toEqual(r.denominators);
  });

  it.each(ref.series)('of $expr agrees with the Taylor series', (r) => {
    const { convergent, exact, denominators } = confrac(r.expr, { variable: 'x', terms: r.terms });
    // The error at x is below a multiple of x^(degree of agreement); compare at two small points.
    const c = r.coefficients.map((v) => pairOf(v)[0]);
    const taylor = (x: number): number => c.reduceRight((s, v) => s * x + v, 0);
    const error = (x: number): number => Math.abs(pairOf(convergent, { x })[0] - taylor(x));
    if (exact) expect(error(0.01)).toBeLessThan(1e-15);
    else {
      expect(denominators).toHaveLength(r.terms);
      expect(error(0.02)).toBeLessThan(0.02 ** (r.terms - 1));
    }
  });

  it('writes the nested form', () => {
    const f = confrac('tan(x)', { variable: 'x', terms: 4 });
    expect(String(f)).toBe('x/(1 + x^2/(-3 + x^2/5))');
    expectSame(String(f), f.convergent);
    expect(confrac('355/113').exact).toBe(true);
    expect(confrac('sqrt(2)', { terms: 4 }).convergent).toBe('17/12');
  });

  it('rejects a pole and invalid options', () => {
    expect(() => confrac('1/x', { variable: 'x' })).toThrow(RangeError);
    expect(() => confrac('pi', { terms: 0 })).toThrow(RangeError);
    expect(() => confrac(NaN)).toThrow();
  });
});

describe('explicit and decomp', () => {
  it('explicit shows the values and computes nothing', () => {
    const text = explicit('m*v^2/2', { m: 80, v: -3 });
    expect(text).toBe('80 * (-3) ^ 2 / 2');
    expect(pairOf(text)[0]).toBe(360);
    expect(explicit('m*v^2/2', { m: 80, v: 'v0 + a' }, ['v'])).toBe('m * (v0 + a) ^ 2 / 2');
    // Values are put in at the same time.
    expect(pairOf(explicit('x - y', { x: 'y', y: 'x' }), { x: 1, y: 5 })[0]).toBe(4);
    expect(() => explicit('', {})).toThrow(TypeError);
  });

  it.each([
    'sin(x + y)^2*(x + y)',
    'sqrt(x^2 + y^2)/(1 + sqrt(x^2 + y^2)) + exp(-sqrt(x^2 + y^2))',
    '(x*y + 1)^3 + cos(x*y + 1)/(x*y + 1)',
  ])('decomp(%s) gives the expression back', (text) => {
    const { expr, definitions } = decomp(text);
    expect(definitions.length).toBeGreaterThan(0);
    let back = expr;
    for (const [name, value] of [...definitions].reverse()) {
      back = back.replace(new RegExp(`\\b${name}\\b`, 'g'), `(${value})`);
    }
    expect(back).not.toMatch(/\bt\d/);
    expectSame(back, text);
  });

  it('decomp takes a list and options', () => {
    const { expr, definitions } = decomp(['sin(x + y)', '1/(x + y)'], { prefix: 'u' });
    expect(definitions).toEqual([['u1', 'x + y']]);
    expect(expr).toEqual(['sin(u1)', '1/u1']);
    expect(decomp('sin(x + y)*(x + y)', { max: 0 }).definitions).toEqual([]);
    expect(decomp('sin(x + y)*(x + y)', { parts: ['func'] }).definitions).toEqual([]);
  });
});

describe('symbolicPrincipalValue', () => {
  it.each(ref.principal)('of $expr from $a to $b', (r) => {
    const text = symbolicPrincipalValue(r.expr, 'x', r.a, r.b);
    expectPair(pairOf(text), [r.value, 0], 1e-12, text);
  });

  it('is exact, also on the whole line', () => {
    expect(symbolicPrincipalValue('1/x', 'x', -1, 2)).toBe('log(2)');
    expect(symbolicPrincipalValue('1/(x^2 - 1)', 'x', 0, Infinity)).toBe('0');
    expect(symbolicPrincipalValue('x/(1 + x^2)', 'x', -Infinity, Infinity)).toBe('0');
  });

  it('does not exist at a pole of even order or at an end', () => {
    expect(() => symbolicPrincipalValue('1/x^2', 'x', -1, 1)).toThrow(RangeError);
    expect(() => symbolicPrincipalValue('1/x', 'x', 0, 1)).toThrow(RangeError);
    expect(() => symbolicPrincipalValue('1/x', 'x', NaN, 1)).toThrow();
  });
});

describe('rewrite in terms of a named function', () => {
  it.each(ref.rewrite)('$expr by $target', (r) => {
    const text = String(rewrite(r.expr, r.target as RewriteTarget));
    expectPair(pairOf(text, { x: r.x }), pairFrom(r.value), 1e-13, text);
    if (r.target === 'gamma' || r.target === 'factorial') {
      expect(text).toContain(r.target === 'gamma' ? 'gamma(' : '!');
    } else if (r.target === 'erf' || r.target === 'atanh' || r.target === 'asinh') {
      expect(text).toContain(`${r.target}(`);
    }
  });

  it('writes sign, abs, heaviside and max by each other', () => {
    for (const x of [-1.5, 2.5]) {
      const at = (text: string, target: RewriteTarget): number =>
        pairOf(String(rewrite(text, target)), { x })[0];
      expect(at('abs(x)', 'sign')).toBe(Math.abs(x));
      expect(at('sign(x)', 'heaviside')).toBe(Math.sign(x));
      expect(at('sign(x)', 'abs')).toBe(Math.sign(x));
      expect(at('max(x, 1)', 'abs')).toBe(Math.max(x, 1));
      expect(at('min(x, 1)', 'heaviside')).toBe(Math.min(x, 1));
    }
    expect(() => rewrite('x', 'nothing' as RewriteTarget)).toThrow();
  });
});
