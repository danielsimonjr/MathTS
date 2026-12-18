import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

function outcome(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    return JSON.stringify(Reflect.apply(fn, undefined, args));
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { name: error.name, message: error.message };
  }
}

describe('MathJS index dispatch', () => {
  it.each(['named', 'instance'] as const)('matches the %s API', (surface) => {
    const actual = surface === 'named' ? compat : compat.create(compat.all);
    const expected = surface === 'named' ? oracle : oracle.create(oracle.all);
    for (const [a, b] of [
      [
        [actual.bignumber(0.5), 1],
        [expected.bignumber(0.5), 1],
      ],
      [
        [actual.matrix([1, 2]), 2],
        [expected.matrix([1, 2]), 2],
      ],
      [
        [actual.fraction(1, 3), 1],
        [expected.fraction(1, 3), 1],
      ],
      [
        [actual.complex(1, 2), 1],
        [expected.complex(1, 2), 1],
      ],
      [
        [actual.range(2, 4), 1],
        [expected.range(2, 4), 1],
      ],
      [
        [false, 2n],
        [false, 2n],
      ],
    ]) {
      expect(outcome(actual.index, a)).toEqual(outcome(expected.index, b));
    }
  });
});
