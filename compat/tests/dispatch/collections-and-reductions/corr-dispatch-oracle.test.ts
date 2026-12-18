import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

function outcome(api: { corr: (...args: never[]) => unknown }, args: unknown[]) {
  try {
    return Reflect.apply(api.corr, api, args);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { name: error.name, message: error.message };
  }
}

describe('MathJS corr dispatch', () => {
  it.each(['named', 'instance'] as const)('matches the %s API', (surface) => {
    const actual = surface === 'named' ? compat : compat.create(compat.all);
    const expected = surface === 'named' ? oracle : oracle.create(oracle.all);
    for (const args of [
      [[3], [[]]],
      [[[]], [3]],
      [[[3]], [[]]],
      [[[]], [[]]],
      [
        [1, 2, 3],
        [3, 2, 1],
      ],
    ]) {
      expect(outcome(actual, args)).toEqual(outcome(expected, args));
    }
  });
});
