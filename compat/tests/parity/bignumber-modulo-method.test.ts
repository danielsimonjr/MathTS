import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([1, 3, 8, 64])('matches Decimal modulo at precision %d', (precision) => {
  const actual = compat.create(compat.all, { precision });
  const expected = oracle.create(oracle.all, { precision });
  const values = [
    '-123.456789',
    '123.456789',
    '-4',
    '-0',
    '0',
    '5',
    'Infinity',
    '-Infinity',
    'NaN',
    '1e90',
    '-1e-90',
    '0.125',
    '-0.125',
    '1.5',
    '2',
    '-2',
  ];
  for (const input of values) {
    const candidate = actual.bignumber(input);
    const reference = expected.bignumber(input);
    const modulo = Reflect.get(candidate, 'modulo') as (divisor: string) => object;
    for (const divisor of values) {
      const remainder = modulo.call(candidate, divisor);
      expect(remainder.valueOf(), `${input} modulo ${divisor}`).toBe(
        reference.modulo(divisor).valueOf()
      );
      expect(remainder.constructor).toBe(candidate.constructor);
    }
    expect(() => modulo.call(candidate, 'invalid')).toThrow(
      '[DecimalError] Invalid argument: invalid'
    );
  }
});
