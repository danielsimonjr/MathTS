import { invokeRuntime } from '../../helpers/runtime-call.js';
import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { evaluate, gradient, funm, matrix } from '../../../src/index.js';

it('differentiates sampled values on an uneven matrix grid', () => {
  const xs = matrix([0, 1, 3]);
  const samples = SparseMatrix.fromDense(DenseMatrix.fromArray([[0], [1], [9]]));
  const actual = gradient(samples, xs);
  expect(actual).toBeInstanceOf(SparseMatrix);
  expect(actual.toArray()).toEqual([[1], [2], [4]]);
  const expression = invokeRuntime(evaluate, 'gradient(y, x)', {
    y: samples,
    x: xs,
  }) as SparseMatrix;
  expect(expression).toBeInstanceOf(SparseMatrix);
  expect(expression.toArray()).toEqual(actual.toArray());
  expect(gradient(new Float64Array([0, 1, 9]), xs)).toEqual([1, 2, 4]);
});
it('evaluates a complex-valued scalar callback on a matrix spectrum', () => {
  const f = ({ re, im }: { re: number; im: number }) => ({ re: 2 * re, im: 2 * im });
  const input = [
    [1, 0],
    [0, 3],
  ];
  const expected = {
    re: [
      [2, 0],
      [0, 6],
    ],
    im: [
      [0, 0],
      [0, 0],
    ],
  };
  expect(funm(input, f)).toEqual(expected);
  expect(evaluate('funm(A, f)', { A: matrix(input), f })).toEqual(expected);
});
