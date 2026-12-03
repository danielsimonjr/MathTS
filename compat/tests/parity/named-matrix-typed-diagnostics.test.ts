import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function diagnostic(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    Reflect.apply(fn, undefined, args);
  } catch (error) {
    expect(error).toBeInstanceOf(TypeError);
    const typedError = error as TypeError & { data?: unknown };
    return { message: typedError.message, data: typedError.data };
  }
  throw new Error('Expected matrix to reject these arguments');
}

it('matches the named and instance matrix typed diagnostics', () => {
  for (const args of [[null], [undefined], [Symbol('invalid')], [null, null], [[1], null]]) {
    const expected = diagnostic(mathjs.matrix, args);
    expect(diagnostic(compat.matrix, args)).toEqual(expected);
    expect(diagnostic(compat.default.matrix, args)).toEqual(expected);
  }
});
