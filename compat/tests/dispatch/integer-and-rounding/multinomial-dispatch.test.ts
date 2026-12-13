import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function result(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    const value: unknown = Reflect.apply(fn, undefined, args);
    return { type: typeof value, value: String(value) };
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    const typed = error as Error & { data?: unknown };
    return { name: typed.name, message: typed.message, data: typed.data };
  }
}

it('matches multinomial bigint, overflow, and argument validation', () => {
  for (const args of [
    [1n, 2n],
    [[1n, 2n]],
    [1n, 2],
    [9007199254740992n],
    [9007199254740991n, 1n],
    [1000n, 1000n],
    [[true, 1]],
    [[[1], [2]]],
    [Symbol('x')],
  ]) {
    const expected = result(mathjs.multinomial, args);
    expect(result(compat.multinomial, args)).toEqual(expected);
    expect(result(compat.default.multinomial, args)).toEqual(expected);
  }
});

it('matches multinomial with mixed bigint and BigNumber or Fraction inputs', () => {
  const cases = [
    [compat.bignumber(2), mathjs.bignumber(2)],
    [compat.fraction(2), mathjs.fraction(2)],
    [compat.fraction(0.5), mathjs.fraction(0.5)],
  ];
  for (const [value, reference] of cases) {
    const expected = result(mathjs.multinomial, [1n, reference]);
    expect(result(compat.multinomial, [1n, value])).toEqual(expected);
    expect(result(compat.default.multinomial, [1n, value])).toEqual(expected);
  }
});
