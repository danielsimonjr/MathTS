import { invokeRuntime } from '../../helpers/runtime-call.js';
import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  evaluate,
  matrix,
  softmax,
  cumprod,
  cummax,
  cummin,
  cumtrapz,
  logsumexp,
} from '../../../src/index.js';

it.each(Object.entries({ softmax, cumprod, cummax, cummin, cumtrapz }))(
  '%s preserves matrix representation and orientation',
  (name, scan) => {
    const samples = [2, -1, 3];
    const expected = scan(new Float64Array(samples));
    const native = DenseMatrix.fromArray([[2, -1, 3]]);
    for (const [input, data] of [
      [native, [expected]],
      [SparseMatrix.fromDense(DenseMatrix.fromArray([[2], [-1], [3]])), expected.map((v) => [v])],
      [matrix(samples), expected],
    ] as const) {
      for (const result of [scan(input), evaluate(name + '(y)', { y: input })]) {
        if (typeof result !== 'object' || result === null) throw new TypeError('Expected a matrix');
        expect(result.constructor).toBe(input.constructor);
        expect(result.toArray()).toEqual(data);
      }
    }
  }
);
it('uses matrix abscissae and returns a scalar log-sum-exp', () => {
  const x = matrix([1, 2, 4]);
  expect(cumtrapz([1, 3, 5], x)).toEqual([0, 2, 10]);
  const y = DenseMatrix.fromArray([[1], [3], [5]]);
  expect(cumtrapz(y, x).toArray()).toEqual([[0], [2], [10]]);
  expect(evaluate('logsumexp(y)', { y })).toBe(logsumexp([1, 3, 5]));
});

it('logsumexp propagates a scalar NaN (scipy, #1627) and a NaN sample, and rejects text', () => {
  expect(invokeRuntime(logsumexp, NaN)).toBeNaN();
  expect(() => invokeRuntime(logsumexp, 'abc')).toThrow(TypeError);
  expect(logsumexp([1, NaN, 2])).toBeNaN();
});
