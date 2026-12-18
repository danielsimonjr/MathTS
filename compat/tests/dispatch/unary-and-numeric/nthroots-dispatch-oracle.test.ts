import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

function outcome(
  api: { nthRoots: (...args: never[]) => unknown; format: (...args: never[]) => unknown },
  args: unknown[]
) {
  try {
    return Reflect.apply(api.format, api, [Reflect.apply(api.nthRoots, api, args)]);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { name: error.name, message: error.message };
  }
}

describe('MathJS nthRoots dispatch', () => {
  it.each(['named', 'instance'] as const)('matches %s inputs and conversions', (surface) => {
    const actual = surface === 'named' ? compat : compat.create(compat.all);
    const expected = surface === 'named' ? oracle : oracle.create(oracle.all);
    for (const args of [
      ['2 + 3i', 2],
      ['abc', 2],
      ['5 cm', 0],
      [Infinity, 3],
      [-Infinity, 3],
    ]) {
      expect(outcome(actual, args)).toEqual(outcome(expected, args));
    }
    expect(outcome(actual, [actual.fraction(1, 3), 2])).toEqual(
      outcome(expected, [expected.fraction(1, 3), 2])
    );
    expect(outcome(actual, [2, actual.bignumber(2)])).toEqual(
      outcome(expected, [2, expected.bignumber(2)])
    );
  });
});
