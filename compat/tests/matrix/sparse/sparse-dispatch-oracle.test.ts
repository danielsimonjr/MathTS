import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

function errorDetails(run: () => unknown) {
  try {
    run();
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return { message: error.message, data: Reflect.get(error, 'data') };
  }
  throw new Error('Expected sparse to throw');
}

describe('sparse argument routing against MathJS 15.3.0', () => {
  it.each(['named', 'instance'] as const)('matches the %s API', (surface) => {
    const expected = surface === 'named' ? oracle : oracle.create(oracle.all);
    const actual = surface === 'named' ? compat : compat.create(compat.all);
    expect(Object.keys(Reflect.get(actual.sparse, 'signatures'))).toEqual(
      Object.keys(Reflect.get(expected.sparse, 'signatures'))
    );
    const call = (args: unknown[]) => Reflect.apply(actual.sparse, actual, args);
    const reference = (args: unknown[]) => Reflect.apply(expected.sparse, expected, args);

    for (const args of [[], [[1, 2]], [[1, 2], 'number'], ['number']]) {
      expect(actual.format(call(args))).toBe(expected.format(reference(args)));
    }
    for (const args of [
      [3, 2],
      [[1, 2], 3],
      [[1, 2], undefined],
      [[1, 2], true],
      ['number', 2],
      ['unknown'],
      [null],
    ]) {
      expect(errorDetails(() => call(args))).toEqual(errorDetails(() => reference(args)));
    }
    expect(errorDetails(() => call([actual.unit('2 cm'), 2]))).toEqual(
      errorDetails(() => reference([expected.unit('2 cm'), 2]))
    );
  });
});
