import { runtimeFunction } from '../../helpers/runtime-surface.js';
import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { sweepPool } from '../../parity/oracle-harness/sweep.js';

it('matches resize over the differential argument pool', () => {
  expect([...sweepPool({ only: ['resize'] }).labels]).toEqual([]);
});

it('matches string resizing and validation in named and instance calls', () => {
  const instance = compat.create(compat.all);
  function outcomes(
    resize: (value: string, size: never, fill: string) => unknown,
    matrixSize: unknown
  ) {
    return [[2], matrixSize, [], 3, 0.5, -3, null].map((size) => {
      try {
        return resize('abc', size as never, '_');
      } catch (error) {
        if (error instanceof TypeError && size === null) {
          // Bun includes the source expression in its null property error.
          return [error.name, error.message.replace(/ \(evaluating '(?:size|sz)\[0\]'\)$/, '')];
        }
        if (error instanceof Error) return [error.name, error.message];
        throw error;
      }
    });
  }
  const expected = outcomes(
    runtimeFunction<typeof compat.resize>(mathjs.resize),
    mathjs.matrix([5])
  );
  expect(outcomes(compat.resize, compat.matrix([5]))).toEqual(expected);
  expect(outcomes(instance.resize as typeof compat.resize, instance.matrix([5]))).toEqual(expected);
});

it('matches invalid resize dimensions for arrays, scalars, and matrices', () => {
  function diagnostic(fn: (...args: never[]) => unknown, args: unknown[]) {
    try {
      Reflect.apply(fn, undefined, args);
    } catch (error) {
      expect(error).toBeInstanceOf(TypeError);
      const typed = error as TypeError & { data?: unknown };
      return {
        message: typed.message.replace(/ \(evaluating '(?:size|sz)\[0\]'\)$/, ''),
        data: typed.data,
      };
    }
    throw new Error('Expected resize to reject the dimensions');
  }

  for (const [input, reference] of [
    [null, null],
    [
      [1, 2],
      [1, 2],
    ],
    [compat.matrix([1, 2]), mathjs.matrix([1, 2])],
  ]) {
    for (const dims of [null, undefined, {}, 3, Symbol('x')]) {
      const expected = diagnostic(mathjs.resize, [reference, dims]);
      expect(diagnostic(compat.resize, [input, dims])).toEqual(expected);
      expect(diagnostic(compat.default.resize, [input, dims])).toEqual(expected);
    }
  }
  expect(Reflect.apply(compat.resize, undefined, [[1, 2], { length: 0 }])).toBe(1);
});
