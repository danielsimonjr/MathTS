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

it.each(['identity', 'ones', 'zeros'] as const)('matches %s bigint dimensions', (name) => {
  function normalize(result: unknown): unknown {
    if (Array.isArray(result)) return result.map(normalize);
    if (compat.isBigNumber(result) || mathjs.isBigNumber(result)) {
      return { bigNumber: String(result) };
    }
    const matrix = result as { storage?: () => string; toArray?: () => unknown } | null;
    if (typeof matrix?.storage === 'function' && typeof matrix.toArray === 'function') {
      return { storage: matrix.storage(), data: normalize(matrix.toArray()) };
    }
    return result;
  }

  function run(fn: (...args: never[]) => unknown, args: unknown[]) {
    try {
      return normalize(Reflect.apply(fn, undefined, args));
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      return { name: error.name, message: error.message, data: Reflect.get(error, 'data') };
    }
  }

  const calls = [
    [2n],
    [2, 2n],
    [[2n, 2]],
    [2n, 'dense'],
    [9007199254740992n],
    [-9007199254740992n],
  ];
  for (const args of calls) {
    const expected = run(mathjs[name], args);
    expect(run(compat[name], args)).toEqual(expected);
    expect(run(compat.default[name], args)).toEqual(expected);
  }
  for (const reversed of [false, true]) {
    const inputs = (big: unknown) => (reversed ? [big, 2n] : [2n, big]);
    const expected = run(mathjs[name], inputs(mathjs.bignumber(2)));
    expect(run(compat[name], inputs(compat.bignumber(2)))).toEqual(expected);
  }
});
