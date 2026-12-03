import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function result(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    return { value: Reflect.apply(fn, undefined, args) };
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    const typed = error as TypeError & { data?: unknown };
    return { name: typed.name, message: typed.message, data: typed.data };
  }
}

it.each(['larger', 'largerEq', 'smaller', 'smallerEq'] as const)(
  'matches %s diagnostics and results for mixed operand types',
  (name) => {
    for (const first of ['bad', '2', 2, true, 2n, [2], null, Symbol('x')]) {
      for (const args of [[first], [first, {}], [first, null], [first, 1]]) {
        const expected = result(mathjs[name], args);
        expect(result(compat[name], args)).toEqual(expected);
        expect(result(compat.default[name], args)).toEqual(expected);
      }
    }
  }
);
