import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([3, 8, 64])(
  'matches Decimal fixed and explicit hexadecimal formats at precision %d',
  (precision) => {
    const actual = compat.create(compat.all, { precision });
    const expected = oracle.create(oracle.all, { precision });

    for (const input of [
      '-0',
      '.123',
      '-.123',
      '999.123',
      '1e-25',
      '1e25',
      '12.5',
      'Infinity',
      'NaN',
    ]) {
      const candidate = actual.bignumber(input);
      const reference = expected.bignumber(input);
      const toHex = Reflect.get(candidate, 'toHex');
      expect(toHex).toBe(Reflect.get(candidate, 'toHexadecimal'));
      const expectedHex = Reflect.get(reference, 'toHex');
      for (const args of [[], [1, 0], [2, 8], [4, 1], [4, 4], [undefined, 9]]) {
        expect(Reflect.apply(toHex, candidate, args), input).toBe(
          Reflect.apply(expectedHex, reference, args)
        );
      }
      for (const [args, value] of [
        [[0], 0],
        [[4, 9], 9],
        [[4, null], null],
      ] as const) {
        expect(() => Reflect.apply(toHex, candidate, args)).toThrow(
          `[DecimalError] Invalid argument: ${value}`
        );
      }
    }
  }
);
