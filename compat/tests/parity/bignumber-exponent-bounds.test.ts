import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('applies inclusive Decimal exponent limits with constructor isolation', () => {
  const math = compat.create(compat.all);
  const actual = math.BigNumber;
  const reference = oracle.create(oracle.all);
  const expected = Reflect.get(reference, 'BigNumber');
  for (const name of ['minE', 'maxE'] as const) {
    expect(Object.getOwnPropertyDescriptor(actual, name)).toEqual(
      Object.getOwnPropertyDescriptor(expected, name)
    );
  }
  for (const literal of ['1e9000000000000000', '1e9000000000000001', '-1e-9000000000000001']) {
    expect(actual(literal).valueOf()).toBe(expected(literal).valueOf());
    expect(math.bignumber(literal).valueOf()).toBe(reference.bignumber(literal).valueOf());
  }
  actual.minE = expected.minE = -2;
  actual.maxE = expected.maxE = 2;
  for (const literal of ['-Infinity', 'NaN', '9e2', '-1e3', '1e-2', '-1e-3', '-0']) {
    expect(actual(literal).valueOf()).toBe(expected(literal).valueOf());
  }
  expect(actual('900').times(10).valueOf()).toBe(expected('900').times(10).valueOf());
  expect(actual('-0.01').div(10).valueOf()).toBe(expected('-0.01').div(10).valueOf());
  expect(compat.create(compat.all).BigNumber('1e3').valueOf()).toBe('1000');
});
