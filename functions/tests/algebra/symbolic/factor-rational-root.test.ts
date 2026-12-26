import { expect, test } from 'vitest';
import { apart, factor } from '../../../src/typed/algebra/polynomial-cas.js';
import { evaluate } from '../../../src/index.js';

test('does not round nonzero rational remainders into linear factors', () => {
  // At x = 1/q both remainders are strictly positive and less than 1e-6.
  for (const [q, degree] of [
    [11, 7],
    [1000003, 2],
  ] as const) {
    const result = factor(q + '*x^' + degree + '+' + q + '*x-1');
    expect(evaluate(result, { x: 1 })).toBe(2 * q - 1);
    expect(evaluate(result, { x: 0 })).toBe(-1);
  }
});

test('retains genuine repeated rational roots and leading content', () => {
  const result = factor('12*x^2-12*x+3');
  expect(evaluate(result, { x: 0.5 })).toBe(0);
  expect(evaluate(result, { x: 1 })).toBe(3);
  expect(result).toContain('2*x - 1');
});

test('partial fractions introduce no poles at near-roots', () => {
  const result = apart('1/(1000003*x^2+1000003*x-1)', 'x');
  expect(evaluate(result, { x: -1 })).toBe(-1);
  const genuine = apart('1/(4*x^2-1)', 'x');
  expect(evaluate(genuine, { x: 1 })).toBeCloseTo(1 / 3, 14);
});
