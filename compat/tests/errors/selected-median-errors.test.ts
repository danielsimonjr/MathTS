import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each(['median', 'mad'] as const)(
  'matches selected %s errors without changing valid results',
  (name) => {
    const bundle = `${name}Dependencies` as const;
    const actual = compat.create({
      [bundle]: compat[bundle],
      matrixDependencies: compat.matrixDependencies,
    });
    const expected = oracle.create({
      [bundle]: oracle[bundle],
      matrixDependencies: oracle.matrixDependencies,
    });

    function outcome(fn: unknown, input: unknown): unknown {
      try {
        return Reflect.apply(fn as (x: unknown) => unknown, undefined, [input]);
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        return [error.constructor, error.message, { ...error }];
      }
    }

    for (const input of [[], [[], []], 'invalid', ['invalid'], [2, 5, 9], [NaN]]) {
      expect(outcome(actual[name], input)).toEqual(outcome(expected[name], input));
    }
    expect(outcome(actual[name], actual.matrix([]))).toEqual(
      outcome(expected[name], expected.matrix([]))
    );
    for (const input of [[[], []], [NaN], [[2, 5, 9]]]) {
      expect(outcome(actual[name], actual.matrix(input))).toEqual(
        outcome(expected[name], expected.matrix(input))
      );
    }
  }
);
