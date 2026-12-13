import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it.each([0, 1, 2, 3, 4, 5, 6, 7, 8] as const)(
  'matches real powers of negative BigNumbers with owner rounding %i',
  (rounding) => {
    const a = compat.create(compat.all, { predictable: true });
    const b = mathjs.create(mathjs.all, { predictable: true });
    for (const precision of [1, 7, 1050]) {
      for (const bounds of [
        { minE: -9e15, maxE: 9e15 },
        { minE: -1, maxE: 1 },
      ]) {
        const config = { precision, rounding, ...bounds };
        const A = a.BigNumber.clone(config);
        const B = Reflect.get(b, 'BigNumber').clone(config);
        for (const exponent of ['0.5', '-0.5', '1.125', '1e-400', '100.125', '-100.125']) {
          const actual = a.pow(new A(-4), a.bignumber(exponent)) as InstanceType<typeof A>;
          const expected = b.pow(new B(-4), b.bignumber(exponent));
          expect(actual.valueOf()).toBe(expected.valueOf());
          expect(actual.constructor).toBe(A);
        }
      }
    }
  }
);

it('keeps complex and underflowing negative bases on the MathJS branches', () => {
  const a = compat.create(compat.all);
  const b = mathjs.create(mathjs.all);
  for (const text of ['-4', '-1e-400']) {
    const x = a.pow(a.bignumber(text), a.bignumber('0.5'));
    const expected = b.pow(b.bignumber(text), b.bignumber('0.5'));
    expect(a.typeOf(x)).toBe(b.typeOf(expected));
    expect(String(x)).toBe(String(expected));
  }
});

it.each([0, 21])(
  'keeps fractional powers of one in the base constructor with toExpPos %i',
  (toExpPos) => {
    const a = compat.create(compat.all);
    const b = mathjs.create(mathjs.all);
    const settings = { precision: 1050, minE: 0, maxE: 1, toExpPos };
    const A = a.BigNumber.clone(settings);
    const B = Reflect.get(b, 'BigNumber').clone(settings);
    for (const [exponent, exact] of [
      ['1.125', '1'],
      ['1e-1000000', '1'],
      ['100.125', 'NaN'],
    ]) {
      const result = a.pow(new A(1), a.bignumber(exponent)) as InstanceType<typeof A>;
      const expected = b.pow(new B(1), b.bignumber(exponent));
      expect(result.valueOf()).toBe(expected.valueOf());
      expect(result.toFixed()).toBe(exact);
      expect(result.constructor).toBe(A);
    }
  }
);
