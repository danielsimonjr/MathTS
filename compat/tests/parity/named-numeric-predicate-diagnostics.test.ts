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

it.each(['isBounded', 'isNumeric', 'hasNumericValue', 'isFinite'] as const)(
  'matches MathJS %s results and error data',
  (name) => {
    for (const args of [[], [{}], [Symbol('x')], [{}, {}], [true], ['2'], [Infinity], [null]]) {
      const expected = result(mathjs[name], args);
      expect(result(compat[name], args)).toEqual(expected);
      expect(result(compat.default[name], args)).toEqual(expected);
    }
  }
);

it('uses the same isBounded callback for isFinite arrays', () => {
  for (const input of [[1, Infinity, null], [1, {}], [Symbol('x')]]) {
    const expected = result(mathjs.isFinite, [input]);
    expect(result(compat.isFinite, [input])).toEqual(expected);
    expect(result(compat.default.isFinite, [input])).toEqual(expected);
  }
});
