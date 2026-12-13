import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches Decimal static rounding and sign on named and configured constructors', () => {
  for (const [actual, expected] of [
    [compat, oracle],
    [compat.create(compat.all, { precision: 3 }), oracle.create(oracle.all, { precision: 3 })],
  ] as const) {
    const expectedConstructor = Reflect.get(expected, 'BigNumber') as object;
    for (const name of ['abs', 'ceil', 'floor', 'round', 'trunc', 'sign']) {
      const method = Reflect.get(actual.BigNumber, name) as (value: string) => number | object;
      const reference = Reflect.get(expectedConstructor, name) as (
        value: string
      ) => number | object;
      for (const value of ['-0', '0', '-0.4', '-0.5', '1234.567', '-1234.567', 'Infinity', 'NaN']) {
        const result = method.call(actual.BigNumber, value);
        const expectedResult = reference.call(expectedConstructor, value);
        expect(result.valueOf(), `${name}(${value})`).toBe(expectedResult.valueOf());
        if (typeof result === 'object') expect(result).toBeInstanceOf(actual.BigNumber);
      }
      expect(() => method.call(actual.BigNumber, 'invalid')).toThrow(
        '[DecimalError] Invalid argument: invalid'
      );
    }
  }
});
