import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([1, 2, 8, 64])('matches Decimal integer division at precision %d', (precision) => {
  const actual = compat.create(compat.all, { precision });
  const expected = oracle.create(oracle.all, { precision });
  const values = [
    '999.99',
    '9.999',
    '-0.4',
    '1',
    '-0',
    '0',
    '-1',
    '3',
    'Infinity',
    '-Infinity',
    'NaN',
    '1e90',
    '1e-90',
  ];
  for (const numerator of values) {
    const candidate = actual.bignumber(numerator);
    const reference = expected.bignumber(numerator);
    const divide = Reflect.get(candidate, 'dividedToIntegerBy') as (divisor: string) => object;
    expect(Reflect.get(candidate, 'divToInt')).toBe(divide);
    for (const divisor of values) {
      const quotient = divide.call(candidate, divisor);
      expect(quotient.valueOf(), `${numerator} / ${divisor}`).toBe(
        reference.divToInt(divisor).valueOf()
      );
      expect(quotient.constructor).toBe(candidate.constructor);
    }
    expect(() => divide.call(candidate, 'invalid')).toThrow(
      '[DecimalError] Invalid argument: invalid'
    );
  }
});

it('rounds the truncated integer in each Decimal constructor mode', () => {
  const actual = compat.create(compat.all, { precision: 2 });
  const expected = oracle.create(oracle.all, { precision: 2 });
  for (let mode = 0; mode <= 8; mode++) {
    Reflect.set(Reflect.get(actual, 'BigNumber'), 'rounding', mode);
    Reflect.set(Reflect.get(expected, 'BigNumber'), 'rounding', mode);
    for (const [numerator, divisor] of [
      ['1200001', '1'],
      ['-1200001', '1'],
      ['1250000.9', '1'],
      ['1250001', '1'],
      ['-1350000.9', '1'],
      ['999.99', '-0.4'],
      ['9.999', '-0.4'],
      ['-0.4', '1e-90'],
      ['1e200', '3'],
      ['-1e-90', '1'],
    ]) {
      const x = actual.bignumber(numerator);
      const divide = Reflect.get(x, 'divToInt') as (divisor: string) => object;
      expect(divide.call(x, divisor).valueOf()).toBe(
        expected.bignumber(numerator).divToInt(divisor).valueOf()
      );
    }
  }
});
