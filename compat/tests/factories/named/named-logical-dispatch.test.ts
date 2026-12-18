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

it('dispatches named nullish calls like MathJS', () => {
  for (const args of [[], [{}], [Symbol('x')], [{}, 2], [null, 2], [1, {}], [[1, null], 2]]) {
    expect(result(compat.nullish, args)).toEqual(result(mathjs.nullish, args));
  }
});

it('dispatches named not calls like MathJS', () => {
  for (const args of [[], [{}], [Symbol('x')], [null], [true], [[0, 1]]]) {
    expect(result(compat.not, args)).toEqual(result(mathjs.not, args));
  }
});
