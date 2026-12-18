import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

function outcome(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    return Reflect.apply(fn, undefined, args);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { name: error.name, message: error.message, data: Reflect.get(error, 'data') };
  }
}

describe('MathJS boolean dispatch', () => {
  it.each(['named', 'instance'] as const)('matches the %s API', (surface) => {
    const actual = surface === 'named' ? compat : compat.create(compat.all);
    const expected = surface === 'named' ? oracle : oracle.create(oracle.all);

    for (const [a, b] of [
      [[], []],
      [[undefined], [undefined]],
      [
        [1, 2],
        [1, 2],
      ],
      [[[0, 'True', null, NaN, 1n]], [[0, 'True', null, NaN, 1n]]],
      [[actual.fraction(1, 3)], [expected.fraction(1, 3)]],
      [
        [actual.complex(1, 2), 2],
        [expected.complex(1, 2), 2],
      ],
      [
        [actual.unit('2 cm'), 2],
        [expected.unit('2 cm'), 2],
      ],
    ]) {
      expect(outcome(actual.boolean, a)).toEqual(outcome(expected.boolean, b));
    }
  });
});
