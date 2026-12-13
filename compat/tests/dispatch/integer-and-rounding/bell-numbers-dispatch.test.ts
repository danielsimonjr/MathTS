import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function result(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    return { value: Reflect.apply(fn, undefined, args) };
  } catch (error) {
    expect(error).toBeInstanceOf(TypeError);
    const typed = error as TypeError & { data?: unknown };
    return { message: typed.message, data: typed.data };
  }
}

it('matches MathJS bellNumbers bigint conversion and invalid-input errors', () => {
  for (const args of [
    [],
    [0n],
    [5n],
    [-1n],
    [9007199254740992n],
    [-9007199254740992n],
    [[1]],
    [Symbol('x')],
  ]) {
    const expected = result(mathjs.bellNumbers, args);
    expect(result(compat.bellNumbers, args)).toEqual(expected);
    expect(result(compat.default.bellNumbers, args)).toEqual(expected);
  }

  const actualBig = compat.bellNumbers(compat.bignumber(8));
  expect(compat.isBigNumber(actualBig)).toBe(true);
  expect(String(actualBig)).toBe(String(mathjs.bellNumbers(mathjs.bignumber(8))));
});
