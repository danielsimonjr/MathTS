import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { sweepPool } from './sweep.js';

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
  const expected = outcomes(mathjs.resize as unknown as typeof compat.resize, mathjs.matrix([5]));
  expect(outcomes(compat.resize, compat.matrix([5]))).toEqual(expected);
  expect(outcomes(instance.resize as typeof compat.resize, instance.matrix([5]))).toEqual(expected);
});
