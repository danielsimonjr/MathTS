import { expect, it } from 'vitest';
import { Complex, COMPLEX_ONE, COMPLEX_ZERO, I } from '../../../src/types/complex/complex.js';

it('uses the same native numbers for exported and class constants', () => {
  expect(Complex.ZERO).toBe(COMPLEX_ZERO);
  expect(Complex.ONE).toBe(COMPLEX_ONE);
  expect(Complex.I).toBe(I);
  expect(Complex.I.mul(Complex.I)).toEqual(new Complex(-1));
  expect(Complex.PI).toEqual(new Complex(Math.PI));
  expect(Complex.E).toEqual(new Complex(Math.E));
  expect(Complex.INFINITY).toEqual(new Complex(Infinity, Infinity));
  expect(Complex.NAN).toEqual(new Complex(NaN, NaN));
  expect(Complex.EPSILON).toBe(1e-15);
});
