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

it.each(['subset', 'permutations', 'multinomial'] as const)('matches %s diagnostics', (name) => {
  for (const args of [[], [null], [undefined], [Symbol('invalid')], [null, null], ['a', null]]) {
    const expected = diagnostic(Reflect.get(mathjs, name), args);
    expect(diagnostic(compat[name], args)).toEqual(expected);
    expect(diagnostic(compat.default[name], args)).toEqual(expected);
  }
});

it('converts boolean subset inputs to strings like MathJS', () => {
  const cases = [
    (index: (n: number) => unknown) => [true, index(0)],
    (index: (n: number) => unknown) => [false, index(1)],
    (index: (n: number) => unknown) => [true, index(0), 'T'],
    (index: (n: number) => unknown) => [false, index(7), 'X', '_'],
  ];
  for (const args of cases) {
    const expected = Reflect.apply(mathjs.subset, undefined, args(mathjs.index));
    expect(Reflect.apply(compat.subset, undefined, args(compat.index))).toEqual(expected);
    expect(Reflect.apply(compat.default.subset, undefined, args(compat.default.index))).toEqual(
      expected
    );
  }
  const invalid = diagnostic(mathjs.subset, [true, {}]);
  expect(diagnostic(compat.subset, [true, {}])).toEqual(invalid);
  expect(diagnostic(compat.default.subset, [true, {}])).toEqual(invalid);
});
