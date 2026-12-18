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
  throw new Error('Expected erf to reject these arguments');
}

it('matches the named and instance erf diagnostics', () => {
  for (const args of [[], [null], [undefined], [{}], [Symbol('invalid')], [null, null]]) {
    const expected = diagnostic(mathjs.erf, args);
    expect(diagnostic(compat.erf, args)).toEqual(expected);
    expect(diagnostic(compat.default.erf, args)).toEqual(expected);
  }
  for (const [build, value] of [
    ['bignumber', '0.5'],
    ['fraction', '1/3'],
  ] as const) {
    const expected = diagnostic(mathjs.erf, [Reflect.apply(mathjs[build], undefined, [value])]);
    expect(diagnostic(compat.erf, [Reflect.apply(compat[build], undefined, [value])])).toEqual(
      expected
    );
    expect(
      diagnostic(compat.default.erf, [Reflect.apply(compat.default[build], undefined, [value])])
    ).toEqual(expected);
  }
});
