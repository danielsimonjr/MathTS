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

it('rejects unsupported objects before examining a matrix format', () => {
  for (const build of [() => ({}), () => new Date(0)]) {
    for (const rest of [[], ['dense'], [{}]]) {
      const expected = diagnostic(mathjs.matrix, [build(), ...rest]);
      expect(diagnostic(compat.matrix, [build(), ...rest])).toEqual(expected);
      expect(diagnostic(compat.default.matrix, [build(), ...rest])).toEqual(expected);
    }
  }
  expect(diagnostic(compat.matrix, [compat.unit('1 m')])).toEqual(
    diagnostic(mathjs.matrix, [mathjs.unit('1 m')])
  );
  const storage = { data: [[1, 0]], size: [1, 2] };
  for (const format of ['dense', 'sparse']) {
    const result = Reflect.apply(compat.matrix, undefined, [storage, format]) as {
      toArray(): unknown;
    };
    expect(result.toArray()).toEqual(storage.data);
  }
});

it('validates the overload before reporting excess matrix arguments', () => {
  for (const args of [
    [null, null, null, null],
    [{}, 'dense', 'number', 1],
    [[1], null, 'number', 1],
    [[1], 'dense', null, 1],
    [[1], 'dense', 'number', 1],
    ['sparse', 'number', null, 1],
    [Symbol('invalid'), 'dense', 'number', 1],
  ]) {
    const expected = diagnostic(mathjs.matrix, args);
    expect(diagnostic(compat.matrix, args)).toEqual(expected);
    expect(diagnostic(compat.default.matrix, args)).toEqual(expected);
  }
});
