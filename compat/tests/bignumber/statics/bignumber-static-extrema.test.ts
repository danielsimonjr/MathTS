import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches static Decimal extrema on named and configured constructors', () => {
  const values = ['-Infinity', 'Infinity', 'NaN', '-0', '0', '-2', '1234.56', '1e30', '1e-30'];
  for (const [actual, expected] of [
    [compat.BigNumber, Reflect.get(oracle, 'BigNumber')],
    [
      compat.create(compat.all, { precision: 3 }).BigNumber,
      Reflect.get(oracle.create(oracle.all, { precision: 3 }), 'BigNumber'),
    ],
  ] as const) {
    for (const name of ['max', 'min']) {
      const extremum = Reflect.get(actual, name) as (...args: string[]) => object;
      const oracleExtremum = Reflect.get(expected, name) as (...args: string[]) => object;
      for (const x of values) {
        for (const y of values) {
          const result = extremum.call(actual, x, y);
          expect(result.valueOf(), `${name}(${x}, ${y})`).toBe(
            oracleExtremum.call(expected, x, y).valueOf()
          );
          expect(result).toBeInstanceOf(actual);
        }
      }
      expect(() => extremum.call(actual)).toThrow('[DecimalError] Invalid argument: undefined');
      expect(() => extremum.call(actual, 'NaN', 'invalid')).toThrow(
        '[DecimalError] Invalid argument: invalid'
      );
    }
  }
});
