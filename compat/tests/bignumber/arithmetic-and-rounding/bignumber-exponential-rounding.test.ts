import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches MathJS exponential formatting across decimal rounding codes', () => {
  const a = compat.create(compat.all);
  const b = oracle.create(oracle.all);
  for (const text of ['-0', '-0.00125', '0.00125', '9.95', '1e+100', 'NaN', '-Infinity']) {
    const x = a.bignumber(text);
    const y = b.bignumber(text);
    const actual = (...args: unknown[]) => Reflect.apply(Reflect.get(x, 'toExponential'), x, args);
    const expected = (...args: unknown[]) => Reflect.apply(y.toExponential, y, args);
    for (const places of [0, 1, 3]) {
      for (const mode of [undefined, 0, 1, 2, 3, 4, 5, 6, 7, 8]) {
        expect(actual(places, mode), `${text}, ${places} places, mode ${mode}`).toBe(
          expected(places, mode)
        );
      }
    }

    expect(actual(undefined, 9)).toBe(expected(undefined, 9));
    for (const places of [-1, 0.5, null, '2', NaN, 1e9 + 1]) {
      expect(() => actual(places, 9)).toThrow(`[DecimalError] Invalid argument: ${places}`);
      expect(() => expected(places, 9)).toThrow(`[DecimalError] Invalid argument: ${places}`);
    }
    for (const mode of [-1, 0.5, null, '4', NaN, 9]) {
      expect(() => actual(1, mode)).toThrow(`[DecimalError] Invalid argument: ${mode}`);
      expect(() => expected(1, mode)).toThrow(`[DecimalError] Invalid argument: ${mode}`);
    }
  }
});
