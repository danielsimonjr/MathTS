import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function diagnostic(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    Reflect.apply(fn, undefined, args);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return { message: error.message, data: Reflect.get(error, 'data') };
  }
  throw new Error('Expected an argument error');
}

it.each([
  [{}, {}],
  [undefined, undefined],
  [null, null],
])('matches the MathJS string arity diagnostic on named and instance calls', (value, extra) => {
  const args = [value, extra];
  const expected = diagnostic(mathjs.string, args);
  for (const surface of [compat, compat.default, compat.create(compat.all)]) {
    expect(diagnostic(surface.string, args)).toEqual(expected);
  }
});
