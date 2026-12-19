import { invokeRuntime } from '../../helpers/runtime-call.js';
import { describe, it, expect } from 'vitest';
import { NoClosedFormError } from '../../../src/cas/symbolic-core/no-closed-form.js';
import {
  summation,
  symbolicProduct,
  laplace,
  inverseLaplace,
  symbolicPartialDerivative,
  casDerivative,
  derivative,
} from '../../../src/index.js';

describe('clone oracle — foldIntegerRange (summation / symbolicProduct)', () => {
  it('summation 1..100 = 5050', () => {
    expect(summation('k', 'k', 1, 100)).toBe(5050);
  });

  it('symbolicProduct 1..5 = 120', () => {
    expect(symbolicProduct('k', 'k', 1, 5)).toBe(120);
  });

  it('empty range returns sum identity 0 and product identity 1', () => {
    expect(summation('k', 'k', 5, 4)).toBe(0);
    expect(symbolicProduct('k', 'k', 5, 4)).toBe(1);
  });

  it('non-integer bounds throw RangeError (#1000)', () => {
    expect(() => summation('k', 'k', 1.5, 3.5)).toThrow(RangeError);
    expect(() => symbolicProduct('k', 'k', 1.5, 3.5)).toThrow(RangeError);
  });

  it('NaN bound throws Error with JSON.stringify(NaN) === null in the message', () => {
    expect(() => summation('k', 'k', NaN, 3)).toThrow(Error);
    expect(() => summation('k', 'k', NaN, 3)).toThrow(
      'summation: bounds must be finite numbers (symbolic bounds are not supported; got lower bound null, upper bound 3)'
    );
    expect(() => symbolicProduct('k', 'k', 1, NaN)).toThrow(Error);
    expect(() => symbolicProduct('k', 'k', 1, NaN)).toThrow(
      'symbolicProduct: bounds must be finite numbers (symbolic bounds are not supported; got lower bound 1, upper bound null)'
    );
  });

  it('Infinity bound throws Error with JSON.stringify(Infinity) === null in the message', () => {
    expect(() => summation('k', 'k', 1, Infinity)).toThrow(
      'summation: bounds must be finite numbers (symbolic bounds are not supported; got lower bound 1, upper bound null)'
    );
    expect(() => symbolicProduct('k', 'k', -Infinity, 2)).toThrow(
      'symbolicProduct: bounds must be finite numbers (symbolic bounds are not supported; got lower bound null, upper bound 2)'
    );
  });

  it('non-numeric bound throws', () => {
    expect(() => invokeRuntime(summation, 'k', 'k', 1, 'n')).toThrow(
      'summation: bounds must be finite numbers (symbolic bounds are not supported; got lower bound 1, upper bound "n")'
    );
    expect(() => invokeRuntime(symbolicProduct, 'k', 'k', 'n', 3)).toThrow(
      'symbolicProduct: bounds must be finite numbers (symbolic bounds are not supported; got lower bound "n", upper bound 3)'
    );
  });

  it('a > b does not call evalAt (malformed expr still returns identity)', () => {
    expect(summation('((((', 'k', 5, 4)).toBe(0);
    expect(symbolicProduct('((((', 'k', 5, 4)).toBe(1);
    expect(summation('not_a_fn(k)', 'k', 1e15, 1e15 - 1)).toBe(0);
  });

  it('a === b still evaluates once and a throwing term still throws', () => {
    expect(() => summation('((((', 'k', 2, 2)).toThrow(SyntaxError);
    expect(() => summation('((((', 'k', 2, 2)).toThrow('Unexpected end of expression (char 5)');
    expect(() => symbolicProduct('not_a_fn(k)', 'k', 1, 3)).toThrow(Error);
    expect(() => symbolicProduct('not_a_fn(k)', 'k', 1, 3)).toThrow(
      'Undefined function "not_a_fn"'
    );
  });
});

describe('clone oracle — string derivative (symbolicPartialDerivative / casDerivative)', () => {
  it('power, trig, exp, log, linear, constant', () => {
    expect(symbolicPartialDerivative('x^2', 'x')).toBe('2*x^1');
    expect(symbolicPartialDerivative('sin(x)', 'x')).toBe('cos(x)');
    expect(symbolicPartialDerivative('cos(x)', 'x')).toBe('-sin(x)');
    expect(symbolicPartialDerivative('exp(x)', 'x')).toBe('exp(x)');
    expect(symbolicPartialDerivative('ln(x)', 'x')).toBe('1/x');
    expect(symbolicPartialDerivative('x', 'x')).toBe('1');
    expect(symbolicPartialDerivative('5', 'x')).toBe('0');
    expect(symbolicPartialDerivative('2*x + 3', 'x')).toBe('2 + 0');
    expect(symbolicPartialDerivative('x^2 + y', 'x')).toBe('2*x^1 + 0');
  });

  it('casDerivative matches derivative() on the same inputs', () => {
    for (const expr of [
      'x^2',
      'sin(x)',
      'cos(x)',
      'exp(x)',
      'log(x)',
      'x',
      '5',
      '2*x + 3',
      'x^2 + y',
    ]) {
      expect(String(casDerivative(expr, 'x'))).toBe(String(derivative(expr, 'x')));
    }
  });

  it('constants-only sum: partial gives per-term zeros, cas matches derivative', () => {
    expect(symbolicPartialDerivative('1 + 2', 'x')).toBe('0 + 0');
    expect(String(casDerivative('1 + 2', 'x'))).toBe(String(derivative('1 + 2', 'x')));
  });

  it('unrecognised term: derivative throws or leaves unevaluated', () => {
    expect(symbolicPartialDerivative('foo(x)', 'x')).toBe('d/dx(foo(x))');
    expect(() => casDerivative('foo(x)', 'x')).toThrow();
  });

  it('empty expression', () => {
    expect(symbolicPartialDerivative('', 'x')).toBe('0');
    expect(String(casDerivative('', 'x'))).toBe(String(derivative('', 'x')));
  });

  it('variable name that is a regex metacharacter (unchanged behavior)', () => {
    expect(symbolicPartialDerivative('a', 'a')).toBe('1');
    expect(() => casDerivative('a.b', 'a')).toThrow();
    expect(symbolicPartialDerivative('1 + 2', '*')).toBe('0 + 0');
    expect(symbolicPartialDerivative('x^2', '*')).toBe('0');
    expect(symbolicPartialDerivative('x^2', '(')).toBe('0');
    expect(() => casDerivative('1 + 2', '*')).toThrow();
    expect(() => symbolicPartialDerivative('sin(x)', '(')).toThrow(SyntaxError);
  });

  it('parentheses, nested functions, unary minus, products, x vs y, whitespace', () => {
    // The term reader leaves the broken placeholder 'd/dx((x) + 0' for this input (#1014 item 2);
    // symbolicPartialDerivative now returns the expression derivative, as mathjs does (1).
    expect(symbolicPartialDerivative('(x + 1)', 'x')).toBe('1');
    expect(String(casDerivative('(x + 1)', 'x'))).toBe(String(derivative('(x + 1)', 'x')));
    expect(String(casDerivative('sin(cos(x))', 'x'))).toBe(String(derivative('sin(cos(x))', 'x')));
  });

  it('casDerivative array overload returns per-element derivatives', async () => {
    const results = await casDerivative(['x^2', '1 + 2'], 'x');
    expect(results).toEqual(['x^2', '1 + 2'].map((e) => String(derivative(e, 'x'))));
  });
});

describe('clone oracle — Laplace table walk (laplace / inverseLaplace)', () => {
  it('documented laplace examples', () => {
    expect(laplace('1', 't', 's')).toBe('1/s');
    expect(laplace('t^2', 't', 's')).toBe('2/s^3');
    expect(laplace('sin(t)', 't', 's')).toBe('1/(s^2 + 1)');
    expect(laplace('exp(-t)', 't', 's')).toBe('1/(s + 1)');
  });

  it('documented inverseLaplace examples', () => {
    expect(inverseLaplace('1/s', 's', 't')).toBe('1');
    expect(inverseLaplace('1/(s + 1)', 's', 't')).toBe('exp(-1*t)');
  });

  it('unknown expression throws NoClosedFormError (#1024)', () => {
    expect(() => laplace('t*sin(t)', 't', 's')).toThrow(NoClosedFormError);
    expect(() => inverseLaplace('1/(s^4+1)', 's', 't')).toThrow(NoClosedFormError);
  });

  it('whitespace is trimmed', () => {
    expect(laplace('  1  ', 't', 's')).toBe('1/s');
    expect(inverseLaplace('  1/s  ', 's', 't')).toBe('1');
  });

  it('inverse Laplace of constant not in table throws (no c/s fallback)', () => {
    expect(() => inverseLaplace('5', 's', 't')).toThrow(NoClosedFormError);
    expect(laplace('5', 't', 's')).toBe('5/s');
  });

  it('regex metacharacter variable is escaped (today’s match behavior)', () => {
    expect(laplace('1', '.', 's')).toBe('1/s');
    expect(laplace('.', '.', 's')).toBe('1/s^2');
    expect(laplace('sin(.)', '.', 's')).toBe('1/(s^2 + 1)');
    expect(inverseLaplace('1/.', '.', 't')).toBe('1');
    expect(laplace('1', '*', 's')).toBe('1/s');
  });
});
