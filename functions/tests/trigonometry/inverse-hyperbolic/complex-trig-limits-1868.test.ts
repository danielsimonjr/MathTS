import { Complex } from '@danielsimonjr/mathts-core';
import { expect, it } from 'vitest';
import { asech } from '../../../src/index.js';
import { factory_acosh as acosh } from '../../../src/factories/internal.js';

it('retains both signs of zero in asinh at the origin', () => {
  for (const re of [0, -0]) {
    for (const im of [0, -0]) {
      const z = new Complex(re, im).asinh();
      expect(z.re).toBe(re);
      expect(z.im).toBe(im);
    }
  }
});

it.each([
  ['sinh', Infinity, -0, Infinity, -0],
  ['cosh', -Infinity, -0, Infinity, 0],
  ['sinh', -0, Infinity, -0, NaN],
  ['cosh', 0, NaN, NaN, 0],
  ['sinh', -Infinity, NaN, -Infinity, NaN],
  ['cosh', -Infinity, Infinity, Infinity, NaN],
  ['sin', -0, Infinity, -0, Infinity],
  ['cos', 0, Infinity, Infinity, -0],
  ['sin', NaN, -0, NaN, -0],
  ['cos', Infinity, -0, NaN, 0],
] as const)('applies the Annex G limit of %s(%s + %si)', (method, x, y, re, im) => {
  const z = new Complex(x, y)[method]();
  expect(z.re).toBe(re);
  expect(z.im).toBe(im);
});

// mpmath 1.3.0 at 120 decimal digits with exact binary64 inputs, rounded to nearest.
it.each([
  [acosh, -1.0000000000000002, 2.1073424255447014e-8],
  [acosh, -1e300, 691.4686750787737],
  [asech, -0.9999999999999999, 1.4901161193847656e-8],
  [asech, -Number.MIN_VALUE, 745.1332191019412],
] as const)('preserves precision on the upper side of the real cut', (fn, x, expected) => {
  const z = fn(x) as Complex;
  expect(Math.abs(z.re - expected)).toBeLessThanOrEqual(expected * Number.EPSILON);
  expect(z.im).toBe(Math.PI);
});
