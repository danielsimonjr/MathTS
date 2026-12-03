import * as oracle from 'mathjs';
import { expect, it } from 'vitest';
import { all, create, factorial } from '../../src/index.js';

type Factorial = (...args: unknown[]) => unknown;

function errorShape(fn: Factorial, args: unknown[]): unknown {
  try {
    return fn(...args);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return {
      constructor: error.constructor,
      name: error.name,
      message: error.message,
      data: (error as Error & { data?: unknown }).data,
    };
  }
}

it('matches MathJS factorial diagnostics on the named and instance APIs', () => {
  const actual = [factorial, create(all).factorial] as Factorial[];
  const reference = [oracle.factorial, oracle.create(oracle.all).factorial] as Factorial[];
  const cases = [[], [null], [undefined], [{}], [[1, null]], [[undefined]], [1, 2]];
  for (const [index, fn] of actual.entries()) {
    for (const args of cases) {
      const expected = errorShape(reference[index], args);
      expect(expected).toHaveProperty('message');
      expect(errorShape(fn, args)).toEqual(expected);
    }
  }
});

it('converts bigint inputs like MathJS on named and instance APIs', () => {
  const actual = [factorial, create(all).factorial] as Factorial[];
  const reference = oracle.factorial as Factorial;
  for (const args of [[0n], [5n], [171n], [9007199254740992n], [-9007199254740992n], [[1n, 2n]]]) {
    const expected = errorShape(reference, args);
    for (const fn of actual) {
      expect(errorShape(fn, args)).toEqual(expected);
    }
  }
});
