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

  it('keeps the mathjs layout of cumsum along a dimension of a 3-D array', () => {
    const cube = [
      [
        [1, 2],
        [3, 4],
      ],
      [
        [5, 6],
        [7, 8],
      ],
    ];
    for (const args of [
      [cube, 0],
      [cube, 1],
      [cube, 2],
      [cube, 3],
    ]) {
      const expected = outcome(mathjs.cumsum, args);
      expect(outcome(instance.cumsum, args)).toEqual(expected);
      expect(outcome(shim.cumsum, args)).toEqual(expected);
    }
  });

  it.each(['max', 'min', 'mode', 'sum'] as const)(
    'matches the default instance and the MathJS oracle for %s',
    (name) => {
      const cases = (lib: { matrix(data: unknown): unknown; sparse(data: unknown): unknown }) => [
        [true, false],
        [[1, 2], 0.5],
        [null, 2],
        [lib.matrix([1, 2]), 0.5],
        [lib.sparse([[0, 1]]), 1],
      ];
      const expected = cases(mathjs).map((args) => outcome(mathjs[name], args));
      expect(cases(shim.default).map((args) => outcome(shim.default[name], args))).toEqual(
        expected
      );
      expect(cases(shim).map((args) => outcome(shim[name], args))).toEqual(expected);
    }
  );
});
