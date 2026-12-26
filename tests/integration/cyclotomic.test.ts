import { describe, it, expect } from 'vitest';
import { Cyclotomic, sym2poly, ToNumberField } from '@danielsimonjr/mathts-functions';
import { CyclotomicNumber } from '../../algebra/src/index.js';

describe('cyclotomic consistency with the existing CAS', () => {
  it('annihilates the CAS cyclotomic polynomials with independent root coordinates', () => {
    for (let order = 1; order <= 32; order++) {
      const coefficients = sym2poly(Cyclotomic(order, 'x'))
        .reverse()
        .map((x) => BigInt(x));
      expect(new CyclotomicNumber(order, coefficients).equals(0n)).toBe(true);
    }
  });
  it('agrees with ToNumberField on exact coordinates over Q(i)', () => {
    const exact = ToNumberField('(1+i)/(2-i)', 'i');
    const i = CyclotomicNumber.root(4);
    expect(i.add(1n).div(i.mul(-1n).add(2n)).equals(new CyclotomicNumber(4, exact.coeffs))).toBe(
      true
    );
  });
});
