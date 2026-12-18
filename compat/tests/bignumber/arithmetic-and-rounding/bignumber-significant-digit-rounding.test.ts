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

it('matches MathJS digit-count validation and signed zero', () => {
  const a = compat.create(compat.all);
  const b = oracle.create(oracle.all);
  for (const value of ['-0', '0', '1', '-2.55', 'NaN', 'Infinity']) {
    const actual = a.bignumber(value);
    const expected = b.bignumber(value);
    for (const method of ['toSignificantDigits', 'toSD']) {
      const invoke = (x: unknown, args: unknown[]) =>
        Reflect.apply(Reflect.get(x as object, method), x, args) as { valueOf(): string };
      for (const args of [[], [undefined, 9], [2], [2, 6], [1e9]]) {
        const result = invoke(actual, args);
        expect(result.valueOf()).toBe(invoke(expected, args).valueOf());
        expect(result).not.toBe(actual);
      }
      for (const invalid of [0, -1, 0.5, null, '2', Infinity, NaN, 1e9 + 1]) {
        const message = `[DecimalError] Invalid argument: ${invalid}`;
        expect(() => invoke(actual, [invalid, 9])).toThrow(message);
        expect(() => invoke(expected, [invalid, 9])).toThrow(message);
      }
      for (const mode of [null, '4', 'halfUp']) {
        expect(() => invoke(actual, [2, mode])).toThrow(`[DecimalError] Invalid argument: ${mode}`);
      }
    }
  }
});
