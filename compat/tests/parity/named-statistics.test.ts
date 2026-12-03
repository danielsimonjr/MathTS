import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as shim from '../../src/index.js';

function outcome(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    return { value: JSON.stringify(Reflect.apply(fn, undefined, args)) };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { name: error.name, message: error.message, constructor: error.constructor.name };
  }
}

describe('named statistics (#1855)', () => {
  const instance = shim.create(shim.all);

  it.each(['mean', 'median', 'prod', 'std', 'variance', 'cumsum'] as const)(
    'shares the instance result and error semantics for %s',
    (name) => {
      for (const args of [
        [[1, 2]],
        [[1, 2], 1],
        [
          [
            [1, 2],
            [3, 4],
          ],
          0,
        ],
      ]) {
        const expected = outcome(mathjs[name], args);
        expect(outcome(instance[name], args)).toEqual(expected);
        expect(outcome(shim[name], args)).toEqual(expected);
      }
    }
  );
});
