import { describe, it, expect } from 'vitest';
import { toLeanIdeal } from '../src/write/ideal.js';

function render(fn: string, args: unknown[], result: unknown) {
  return toLeanIdeal({
    version: 1,
    kind: 'polynomial-ideal',
    call: { fn, args, result },
    witness: {},
  });
}

describe('polynomial divisibility and ideal certificates', () => {
  it('requires a univariate Bezout combination in addition to divisibility', () => {
    const args = ['x^2-1', 'x^2-2*x+1'];
    expect(render('PolynomialGCD', args, 'x-1')).toMatchObject({
      claim: 'gcd over Q',
      identities: 3,
    });
    expect(() => render('PolynomialGCD', args, '1')).toThrow(/cofactor/i);
    expect(() => render('PolynomialGCD', args, 'x+1')).toThrow(/remainder/);
    expect(() => render('PolynomialExtendedGCD', [...args, 'x'], ['2*x-2', ['1', '-1']])).toThrow(
      /monic/
    );
  });
  it('restricts multivariate results to common divisibility', () => {
    expect(render('PolynomialGCD', ['x*y', 'x^2'], 'x')).toMatchObject({
      claim: 'common divisor',
      identities: 2,
    });
  });
  it('recognizes the two reduction orders and checks every remainder monomial', () => {
    const args = ['x+y^2', ['x+y^2'], ['x', 'y']];
    expect(render('PolynomialReduce', args, [['1'], '0']).order).toBe('lex');
    expect(render('polynomialReduce', args, { q: ['1'], r: '0' }).order).toBe('grevlex');
    expect(() =>
      render('PolynomialReduce', ['x^2+y', ['x'], ['x', 'y']], [['0'], 'x^2+y'])
    ).toThrow(/Reducible/);
    expect(() =>
      render('polynomialReduce', ['x+y^2', ['x+y^2'], ['x', 'y']], { q: ['0'], r: 'x+y^2' })
    ).toThrow(/Reducible/);
    expect(() => render('PolynomialReduce', args, [['1', '0'], '0'])).toThrow(/quotient/);
  });
  it('respects variable order and keeps constant divisor guards', () => {
    const result = render('PolynomialReduce', ['x/2', ['x+y'], ['y', 'x']], [['0'], 'x/2']);
    expect(result.variables).toEqual(['y', 'x']);
    expect(result.statement).toContain('≠ 0');
    expect(() => render('PolynomialReduce', ['x/2', ['x+y'], ['x', 'y']], [['0'], 'x/2'])).toThrow(
      /Reducible/
    );
  });
  it('checks both inclusions and every S-polynomial', () => {
    const args = [
      ['x^2-y', 'x*y-1'],
      ['x', 'y'],
    ];
    expect(render('GroebnerBasis', args, ['x-y^2', 'y^3-1']).identities).toBe(5);
    expect(
      render('GroebnerBasis', [...args, { monomialOrder: 'grevlex' }], ['x^2-y', 'x*y-1', 'y^2-x'])
        .identities
    ).toBe(8);
    // Equal ideals by construction, but the S-polynomial does not reduce to zero.
    expect(() => render('GroebnerBasis', args, args[0])).toThrow(/remainder/);
  });
  it('checks normalization and handles the zero ideal', () => {
    expect(render('GroebnerBasis', [['0'], ['x']], []).identities).toBe(1);
    expect(() => render('GroebnerBasis', [['x'], ['x']], ['2*x'])).toThrow(/monic/);
    expect(() => render('GroebnerBasis', [['x'], ['x']], ['x', 'x^2'])).toThrow(/reduced/);
  });
  it('distinguishes a common zero set from ideal membership', () => {
    expect(() => render('GroebnerBasis', [['x^2'], ['x']], ['x'])).toThrow(/cofactor/i);
    expect(() => render('GroebnerBasis', [['x'], ['x']], ['x^2'])).toThrow(/remainder/);
    expect(() => render('PolynomialReduce', ['x', ['x^2'], 'x'], [['1/x'], '0'])).toThrow(
      /denominator/
    );
  });
  it('rejects unsupported fields, exponent forms, and undeclared symbols', () => {
    expect(() => render('PolynomialGCD', ['x', 'x', { modulus: 3 }], 'x')).toThrow();
    expect(() =>
      render('PolynomialReduce', ['x', ['x'], 'x', { modulus: 5 }], [['1'], '0'])
    ).toThrow();
    expect(() =>
      render('GroebnerBasis', [['x'], ['x'], { monomialOrder: 'unknown' }], ['x'])
    ).toThrow();
    expect(() => render('PolynomialReduce', ['x', ['x'], 'x'], [['y'], '0'])).toThrow();
    expect(() => render('PolynomialReduce', ['x', ['x'], 'x'], [['x^(-1)'], '0'])).toThrow();
  });
});
