import { expect, it } from 'vitest';
import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';

it('sums decimals at their constructor precision, including cancellation and signed zero', () => {
  const actual = compat.create(compat.all).BigNumber;
  const expected = Reflect.get(mathjs.create(mathjs.all), 'BigNumber');
  const nativeConfig = NativeBigNumber.config();
  const cases = [
    ['1234', '-1234', '0.12345'],
    [-0, -0],
    [-0, 0],
    [1, -1],
    [NaN, 'invalid'],
    [Infinity, -Infinity, 'invalid'],
    ['1e1000000', '1', '-1e1000000'],
    ['1e1000000', '-1e1000000', '1'],
    ['1e9000000000000000', '1e9000000000000000', '-1e9000000000000000'],
  ];
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
    actual.set({ precision: 3, rounding });
    expected.set({ precision: 3, rounding });
    for (const inputs of cases) {
      expect(actual.sum(...inputs).valueOf(), JSON.stringify(inputs)).toBe(
        expected.sum(...inputs).valueOf()
      );
    }
  }
  const bounds = { precision: 1, rounding: 0, minE: -2, maxE: 2 } as const;
  actual.set(bounds);
  expected.set(bounds);
  const bounded = ['-25811e11', '-5399e-11', '13619e15'];
  expect(actual.sum(...bounded).valueOf()).toBe(expected.sum(...bounded).valueOf());
  expect(() => actual.sum()).toThrow('[DecimalError] Invalid argument: undefined');
  expect(compat.BigNumber.sum('0.125', '0.375').valueOf()).toBe('0.5');
  expect(NativeBigNumber.config()).toEqual(nativeConfig);
});
