import { expect, it } from 'vitest';
import { add, evaluate, format, fraction, unit } from '../../src/index.js';

it('prints, adds and converts a Fraction-valued native Unit (#1869)', () => {
  const half = unit(fraction(1, 2), 'm');
  expect(String(half)).toBe('1/2 m');
  expect(format(half)).toBe('1/2 m');
  expect(String(add(half, half))).toBe('1 m');
  expect(String(evaluate('unit(fraction(1, 2), "m") to cm'))).toBe('50 cm');
});
