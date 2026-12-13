import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([3, 8, 64])('matches Decimal static power at precision %d', (precision) => {
  const actual = compat.create(compat.all, { precision }).BigNumber;
  const expected = Reflect.get(oracle.create(oracle.all, { precision }), 'BigNumber');
  const pow = Reflect.get(actual, 'pow') as (x: string, y: string) => object;
  const oraclePow = Reflect.get(expected, 'pow') as (x: string, y: string) => object;
  const bases = [
    '-Infinity',
    'Infinity',
    '-0',
    '0',
    'NaN',
    '-1',
    '1',
    '-0.5',
    '0.5',
    '-2',
    '2',
    '8.125',
    '1.0001',
    '1e-20',
    '-1e-20',
    '1e20',
  ];
  const exponents = [
    '-Infinity',
    'Infinity',
    '-0',
    '0',
    'NaN',
    '-3',
    '-2',
    '-0.5',
    '0.5',
    '2',
    '3',
    '-0.125',
    '0.125',
    '8.125',
  ];

  for (const base of bases) {
    for (const exponent of exponents) {
      const result = pow.call(actual, base, exponent);
      expect(result.valueOf(), `${base} ^ ${exponent}`).toBe(
        oraclePow.call(expected, base, exponent).valueOf()
      );
      expect(result).toBeInstanceOf(actual);
    }
  }
  expect(pow.call(actual, '0.25', '2.5').valueOf()).toBe(
    oraclePow.call(expected, '0.25', '2.5').valueOf()
  );
  expect(() => pow.call(actual, '1', 'invalid')).toThrow(
    '[DecimalError] Invalid argument: invalid'
  );
});
