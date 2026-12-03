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
  throw new Error('Expected the matrix constructor to reject these arguments');
}

it.each(['identity', 'ones', 'zeros'] as const)('matches %s shape diagnostics', (name) => {
  for (const args of [
    [null],
    [undefined],
    [{}],
    [null, null],
    [1, null],
    [1, 1, null],
    [[2], null],
  ]) {
    const expected = diagnostic(mathjs[name], args);
    expect(diagnostic(compat[name], args)).toEqual(expected);
    expect(diagnostic(compat.default[name], args)).toEqual(expected);
  }
});
