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

  it.each(['max', 'min', 'mode', 'sum'] as const)(
    'matches the default instance and the MathJS oracle for %s',
    (name) => {
      const cases = (lib: Pick<typeof mathjs, 'matrix' | 'sparse'>) => [
        [true, false],
        [[1, 2], 0.5],
        [null, 2],
        [lib.matrix([1, 2]), 0.5],
        [lib.sparse([[0, 1]]), 1],
      ];
      const expected = cases(mathjs).map((args) => outcome(mathjs[name], args));
      expect(
        cases(shim.default as unknown as typeof mathjs).map((args) =>
          outcome(shim.default[name], args)
        )
      ).toEqual(expected);
      expect(
        cases(shim as unknown as typeof mathjs).map((args) => outcome(shim[name], args))
      ).toEqual(expected);
    }
  );
});
