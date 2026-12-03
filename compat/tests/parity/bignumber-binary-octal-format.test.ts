import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([3, 8, 64])('matches Decimal binary and octal formats at precision %d', (precision) => {
  const actual = compat.create(compat.all, { precision });
  const expected = oracle.create(oracle.all, { precision });
  for (const text of [
    '-0',
    '0.123',
    '-0.123',
    '999.123',
    '1e-25',
    '1e25',
    '12.5',
    'Infinity',
    'NaN',
  ]) {
    const a = actual.bignumber(text);
    const b = expected.bignumber(text);
    for (const name of ['toBinary', 'toOctal']) {
      for (const args of [[], [1, 0], [2, 8], [4, 1], [4, 4], [undefined, 9]]) {
        expect(Reflect.apply(Reflect.get(a, name), a, args), text).toBe(
          Reflect.apply(Reflect.get(b, name), b, args)
        );
      }
      for (const [args, invalid] of [
        [[0], 0],
        [[4, 9], 9],
        [[4, null], null],
      ] as const) {
        expect(() => Reflect.apply(Reflect.get(a, name), a, args)).toThrow(
          `[DecimalError] Invalid argument: ${invalid}`
        );
      }
    }
  }
});
