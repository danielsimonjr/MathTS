import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches readable Decimal coefficient words, exponent, and sign', () => {
  const instances = [
    [compat, oracle],
    [compat.create(compat.all, { precision: 8 }), oracle.create(oracle.all, { precision: 8 })],
  ] as const;
  const inputs = [
    '0',
    '-0',
    'NaN',
    'Infinity',
    '-Infinity',
    '1234567',
    '12345678',
    '-123456789.01234',
    '0.00000123456789',
    '1.23456789e-9',
    '1e-8',
    '1e-7',
    '1e+28',
    '1e+140',
    '1e-140',
  ];

  for (const [actual, expected] of instances) {
    for (const input of inputs) {
      const candidate = actual.bignumber(input);
      const reference = expected.bignumber(input);
      for (const field of ['d', 'e', 's']) {
        expect(Reflect.get(candidate, field), `${input}.${field}`).toEqual(
          Reflect.get(reference, field)
        );
      }
      expect(candidate.toString()).toBe(reference.toString());
    }
  }
});
