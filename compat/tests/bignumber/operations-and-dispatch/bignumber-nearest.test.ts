import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches MathJS nearest multiples, signed results and omitted steps', () => {
  const a = compat.create(compat.all);
  const b = oracle.create(oracle.all);
  for (const value of [
    '-0',
    '-0.1',
    '-1.5',
    '0',
    '0.1',
    '1.5',
    '9007199254740993.375',
    'NaN',
    '-Infinity',
  ]) {
    const actual = a.bignumber(value);
    const expected = b.bignumber(value);
    for (const step of [undefined, null, '-0', 1, -2, '.25', NaN, Infinity, -Infinity]) {
      for (const mode of [undefined, 0, 1, 2, 3, 4, 5, 6, 7, 8]) {
        const args = [step, mode];
        const result = Reflect.apply(
          Reflect.get(actual, 'toNearest'),
          actual,
          args
        ) as typeof actual;
        const reference = Reflect.apply(expected.toNearest, expected, args);
        expect(result.valueOf(), `${value}, step ${step}, mode ${mode}`).toBe(reference.valueOf());
        expect(result).not.toBe(actual);
      }
    }
  }
});

it('matches MathJS nearest validation order and numeric rounding codes', () => {
  const a = compat.bignumber(2);
  const b = oracle.bignumber(2);
  for (const input of [a, b]) {
    const nearest = (...args: unknown[]) =>
      Reflect.apply(Reflect.get(input, 'toNearest'), input, args);
    for (const mode of [-1, 9, 0.5, NaN, null, 'halfUp']) {
      expect(() => nearest(1, mode)).toThrow(`[DecimalError] Invalid argument: ${mode}`);
      expect(() => nearest('bad', mode)).toThrow('[DecimalError] Invalid argument: bad');
      expect(nearest(null, mode)).toEqual(nearest());
    }
  }
});
