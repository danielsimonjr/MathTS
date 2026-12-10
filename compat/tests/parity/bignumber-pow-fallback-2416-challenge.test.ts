import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';

describe('WP4 Slice 4 challenger: compatDecimalPow custom bounds + foreign large integer exponent (#2416)', () => {
  it('F1: matches mathjs when a foreign large integer exponent overflows resultCtor maxE', () => {
    const a = compat.create(compat.all);
    const b = mathjs.create(mathjs.all);
    const settings = { precision: 20, rounding: 4, minE: -5, maxE: 5 };
    const A = a.BigNumber.clone(settings);
    const B = Reflect.get(b, 'BigNumber').clone(settings);

    const cases: readonly (readonly [string, string])[] = [
      ['0.9999999999999999', '100000000000000000'],
      ['1.0000000000000001', '10000000000000000'],
      ['-1.0000000000000001', '10000000000000001'],
    ];

    for (const [base, exponent] of cases) {
      const expected = b.pow(new B(base), b.bignumber(exponent)).valueOf();
      const actual = a.pow(new A(base), a.bignumber(exponent)).valueOf();
      expect(actual, `${base}^${exponent} @[minE=-5,maxE=5]`).toBe(expected);
    }
  });
});
