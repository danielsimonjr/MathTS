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
  throw new Error('Expected the function to reject these arguments');
}

const symbol = Symbol('invalid');

it.each(['abs', 'addScalar', 'bitNot', 'hypot', 'round', 'sqrt', 'xgcd'] as const)(
  'classifies a Symbol rejected by %s like MathJS',
  (name) => {
    const expected = diagnostic(Reflect.get(mathjs, name), [symbol]);
    expect(diagnostic(compat[name], [symbol])).toEqual(expected);
    expect(diagnostic(compat.default[name], [symbol])).toEqual(expected);
  }
);

it('preserves the arity diagnostic when the extra argument is a Symbol', () => {
  const args = [2, symbol];
  const expected = diagnostic(mathjs.abs, args);
  expect(diagnostic(compat.abs, args)).toEqual(expected);
  expect(diagnostic(compat.default.abs, args)).toEqual(expected);
});
