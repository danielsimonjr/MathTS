import * as compat from '@danielsimonjr/mathts-compat';
import { size as oracleSize } from 'mathjs';
import { expect, it } from 'vitest';

function diagnostic(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    Reflect.apply(fn, undefined, args);
  } catch (error) {
    expect(error).toBeInstanceOf(TypeError);
    const typedError = error as TypeError & { data?: unknown };
    return { message: typedError.message, data: typedError.data };
  }
  throw new Error('Expected size to reject these arguments');
}

it('matches MathJS size diagnostics for named and instance calls', () => {
  for (const args of [[], [undefined], [{}], [Symbol('x')], [{}, {}], [null, null]]) {
    const expected = diagnostic(oracleSize, args);
    expect(diagnostic(compat.size, args)).toEqual(expected);
    expect(diagnostic(compat.default.size, args)).toEqual(expected);
  }
});

it('keeps native matrix dimensions and scalar outputs', () => {
  expect(compat.size(compat.matrix([[1, 2]]))).toEqual([1, 2]);
  expect(compat.size('math')).toEqual([4]);
  expect(compat.size(null)).toEqual([]);
});
