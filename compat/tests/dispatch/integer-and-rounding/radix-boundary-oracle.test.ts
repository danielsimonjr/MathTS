import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

function outcome(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    return Reflect.apply(fn, undefined, args);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { name: error.name, message: error.message };
  }
}

describe('MathJS radix formatting boundaries', () => {
  it.each(['bin', 'oct', 'hex'] as const)('matches named and instance %s', (name) => {
    const actual = compat.create(compat.all);
    const expected = oracle.create(oracle.all);
    const reference = Reflect.get(expected, name);
    for (const args of [
      [Infinity],
      [-Infinity, -3],
      [NaN, 2],
      ['Infinity', 2],
      [0.5, 0],
      [false, '0'],
      [1, NaN],
      [1, Infinity],
      [1, -1],
      [2, 3.5],
      [2, 4],
    ]) {
      const result = outcome(reference, args);
      expect(outcome(compat[name], args)).toEqual(result);
      expect(outcome(actual[name], args)).toEqual(result);
    }

    for (const [a, b] of [
      [
        [actual.bignumber(2), 0],
        [expected.bignumber(2), 0],
      ],
      [
        [actual.bignumber(0.5), 3.5],
        [expected.bignumber(0.5), 3.5],
      ],
      [
        [actual.fraction(1, 3), 2],
        [expected.fraction(1, 3), 2],
      ],
    ]) {
      const result = outcome(reference, b);
      expect(outcome(compat[name], a)).toEqual(result);
      expect(outcome(actual[name], a)).toEqual(result);
    }
  });
});
