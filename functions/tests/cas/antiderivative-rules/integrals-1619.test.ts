/**
 * Issue #1619 row 4 (`int`): indefinite and definite integrals.
 *
 * Oracle: mpmath quadrature (`../calculus/calculus-1619-ref.py`). An antiderivative `F` is checked
 * by `F(b) - F(a)`, which does not depend on the constant or on the form of the text.
 */
import { describe, expect, it } from 'vitest';
import { integrate, symbolicIntegral } from '../../../src/index.js';
import ref from '../calculus/calculus-1619-ref.json';
import { near, valueOf } from '../calculus/ref-1619.js';

const isMarker = (text: string): boolean => /\bintegral\(/.test(text);

describe('indefinite integrals against mpmath quadrature', () => {
  it.each(ref.indefinite)('$f', ({ f, a, b, value }) => {
    const F = symbolicIntegral(f, 'x');
    expect(isMarker(F)).toBe(false);
    near(valueOf(F, { x: b }) - valueOf(F, { x: a }), value, 1e-11);
  });

  it('keeps an integral without a closed form as a marker', () => {
    for (const f of ['x^x', 'sin(sin(x))', 'exp(sin(x))']) {
      expect(isMarker(symbolicIntegral(f, 'x'))).toBe(true);
    }
  });
});

describe('definite integrals against mpmath quadrature', () => {
  it.each(ref.definite)('$f from $a to $b', ({ f, a, b, p, value }) => {
    const text = symbolicIntegral(f, 'x', a, b);
    expect(isMarker(text)).toBe(false);
    near(valueOf(text, p), value, 1e-11);
  });

  it('gives exact texts', () => {
    expect(symbolicIntegral('x^2', 'x', 0, 1)).toBe('1 / 3');
    expect(symbolicIntegral('1/(x^2+1)', 'x', '-Infinity', 'Infinity')).toBe('pi');
    expect(symbolicIntegral('x^2', 'x', 1, 0)).toBe('-1 / 3');
    expect(symbolicIntegral('sin(x)', 'x', 2, 2)).toBe('0');
  });

  it('gives a signed infinity or rejects divergent integrals', () => {
    expect(symbolicIntegral('1/x', 'x', 0, 1)).toBe('Infinity');
    expect(symbolicIntegral('1/x^2', 'x', -1, 1)).toBe('Infinity');
    expect(symbolicIntegral('-x', 'x', 0, 'Infinity')).toBe('-Infinity');
    // Two infinities of opposite signs
    expect(() => symbolicIntegral('1/x', 'x', -1, 1)).toThrow(RangeError);
    expect(() => symbolicIntegral('tan(x)', 'x', 0, 'pi')).toThrow(RangeError);
  });

  it('rejects wrong input', () => {
    expect(() => symbolicIntegral('x', 'x', 0)).toThrow(TypeError);
    expect(() => symbolicIntegral('x', 'x', NaN, 1)).toThrow(TypeError);
  });
});

describe('integrate with exact bounds', () => {
  it('uses the closed form for string bounds and quadrature for numbers', () => {
    expect(integrate('x^2', 'x', '0', '1')).toBe('1 / 3');
    near(integrate('x^2', 'x', 0, 1) as number, 1 / 3, 1e-9);
  });
});
