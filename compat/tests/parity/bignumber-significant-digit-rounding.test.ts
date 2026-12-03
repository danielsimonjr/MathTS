import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches MathJS numeric rounding codes for significant digits', () => {
  const a = compat.create(compat.all);
  const b = oracle.create(oracle.all);
  for (const value of ['2.25', '-2.25', '0.00225', '999.5', 'NaN', 'Infinity']) {
    const actual = a.bignumber(value);
    const expected = b.bignumber(value);
    for (const method of ['toSignificantDigits', 'toSD']) {
      for (let mode = 0; mode <= 8; mode++) {
        const result = Reflect.apply(Reflect.get(actual, method), actual, [2, mode]) as {
          valueOf(): string;
        };
        const reference = Reflect.apply(Reflect.get(expected, method), expected, [2, mode]) as {
          valueOf(): string;
        };
        expect(result.valueOf(), `${value}, mode ${mode}`).toBe(reference.valueOf());
        expect(result).toBeInstanceOf(a.BigNumber);
      }
      for (const mode of [-1, 9, 1.5, NaN, Infinity]) {
        expect(() => Reflect.apply(Reflect.get(actual, method), actual, [2, mode])).toThrow(
          `[DecimalError] Invalid argument: ${mode}`
        );
      }
    }
  }
});
