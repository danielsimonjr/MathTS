import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches per-constructor Decimal exponent settings and formatting', () => {
  const actual = compat.create(compat.all).BigNumber;
  const expected = Reflect.get(oracle.create(oracle.all), 'BigNumber');
  const unaffected = compat.create(compat.all).BigNumber;
  const native = compat.BigNumber;
  for (const key of ['toExpNeg', 'toExpPos'] as const) {
    expect(Object.getOwnPropertyDescriptor(actual, key)).toEqual(
      Object.getOwnPropertyDescriptor(expected, key)
    );
    expect(Object.getOwnPropertyDescriptor(native, key)).toEqual(
      Object.getOwnPropertyDescriptor(Reflect.get(oracle, 'BigNumber'), key)
    );
  }
  const values = ['0', '-0', '1', '-1', '0.01', '0.001', '12.3', '1000', 'NaN', '-Infinity'];
  const actualValues = values.map((value) => actual(value));
  const expectedValues = values.map((value) => expected(value));
  for (const [neg, pos] of [
    [-2, 3],
    [0, 0],
    [-20, 20],
  ]) {
    actual.toExpNeg = expected.toExpNeg = neg;
    actual.toExpPos = expected.toExpPos = pos;
    for (const [index, value] of actualValues.entries()) {
      const reference = expectedValues[index];
      expect(value.toString()).toBe(reference.toString());
      expect(value.valueOf()).toBe(reference.valueOf());
      expect(value.toJSON()).toEqual(reference.toJSON());
      expect(value.toFixed()).toBe(reference.toFixed());
    }
  }
  expect(unaffected.toExpNeg).toBe(-7);
  expect(unaffected.toExpPos).toBe(21);
  expect(native.toExpNeg).toBe(-7);
  expect(native.toExpPos).toBe(21);
});
