import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([1, 3, 16, 64])('matches MathJS integer BigNumber power at precision %d', (precision) => {
  const a = compat.create(compat.all, { precision });
  const b = oracle.create(oracle.all, { precision });
  const bases = ['-Infinity', '-5.25', '-1', '-0', '0', '0.25', '1.1', '2.34', 'Infinity', 'NaN'];
  const exponents = ['-25', '-9', '-4', '-3', '-1', '-0', '0', '1', '2', '3', '4', '9', '25'];
  for (const base of bases) {
    for (const exponent of exponents) {
      const actual = a.pow(a.bignumber(base), a.bignumber(exponent)) as { valueOf(): string };
      const expected = Reflect.apply(b.pow, b, [b.bignumber(base), b.bignumber(exponent)]);
      expect(actual.valueOf(), `${base} ^ ${exponent}`).toBe(expected.valueOf());
      expect(actual).toBeInstanceOf(a.BigNumber);
    }
  }
});

it('uses the base constructor precision across compatibility instances', () => {
  const a = compat.create(compat.all, { precision: 3 });
  const b = compat.create(compat.all, { precision: 8 });
  const expected = oracle.create(oracle.all, { precision: 16 });
  expect(Reflect.set(a.BigNumber, 'precision', 16)).toBe(true);
  const result = b.pow(a.bignumber('1.2345'), b.bignumber('17')) as { valueOf(): string };
  expect(result.valueOf()).toBe(
    Reflect.apply(expected.pow, expected, [
      expected.bignumber('1.2345'),
      expected.bignumber(17),
    ]).valueOf()
  );
});
