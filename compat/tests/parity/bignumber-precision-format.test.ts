import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches MathJS precision formatting with rounding codes and constructor exponent thresholds', () => {
  for (const toExpNeg of [-7, -2, 0]) {
    const a = compat.create(compat.all);
    const b = oracle.create(oracle.all);
    for (const pkg of [a, b]) {
      Reflect.set(Reflect.get(pkg, 'BigNumber'), 'toExpNeg', toExpNeg);
      Reflect.set(Reflect.get(pkg, 'BigNumber'), 'toExpPos', 1);
    }
    for (const text of [
      '-0',
      '0',
      '0.00995',
      '-0.0995',
      '0.125',
      '9.95',
      '999.5',
      'NaN',
      'Infinity',
    ]) {
      const x = a.bignumber(text);
      const y = b.bignumber(text);
      const actual = (...args: unknown[]) => Reflect.apply(Reflect.get(x, 'toPrecision'), x, args);
      const expected = (...args: unknown[]) => Reflect.apply(y.toPrecision, y, args);
      for (const digits of [1, 2, 3, 5]) {
        for (const mode of [undefined, 0, 1, 2, 3, 4, 5, 6, 7, 8]) {
          expect(actual(digits, mode), `${text}, ${digits} digits, mode ${mode}`).toBe(
            expected(digits, mode)
          );
        }
      }
      expect(actual(undefined, 9)).toBe(expected(undefined, 9));
      for (const digits of [0, -1, 0.5, null, '2', NaN, 1e9 + 1]) {
        expect(() => actual(digits, 9)).toThrow(`[DecimalError] Invalid argument: ${digits}`);
        expect(() => expected(digits, 9)).toThrow(`[DecimalError] Invalid argument: ${digits}`);
      }
      for (const mode of [-1, 0.5, null, '4', NaN, 9]) {
        expect(() => actual(2, mode)).toThrow(`[DecimalError] Invalid argument: ${mode}`);
        expect(() => expected(2, mode)).toThrow(`[DecimalError] Invalid argument: ${mode}`);
      }
    }
  }
});
