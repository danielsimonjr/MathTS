import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  bfgs,
  evaluate,
  gradientDescent,
  levenbergMarquardt,
  matrix,
  nelderMead,
} from '../../../src/index.js';

const cost = ([x, y]: number[]) => (x - 1) ** 2 + (y + 2) ** 2;
const residual = ([x, y]: number[]) => [x - 1, y + 2];
const optimizers = { bfgs, gradientDescent, nelderMead };

it.each([...Object.keys(optimizers), 'levenbergMarquardt'])(
  '%s accepts matrix starts with unchanged callbacks and result records',
  (name) => {
    const solve = (point: Parameters<typeof bfgs>[1]) =>
      name === 'levenbergMarquardt'
        ? levenbergMarquardt(residual, point)
        : optimizers[name as keyof typeof optimizers](cost, point);
    const expected = solve([3, 4]);
    const row = DenseMatrix.fromArray([[3, 4]]);
    for (const start of [
      matrix([3, 4]),
      row,
      SparseMatrix.fromDense(DenseMatrix.fromArray([[3], [4]])),
    ]) {
      expect(solve(start)).toEqual(expected);
      expect(
        evaluate(name + '(objective, start)', {
          objective: name === 'levenbergMarquardt' ? residual : cost,
          start,
        })
      ).toEqual(expected);
    }
    expect(() =>
      solve(
        DenseMatrix.fromArray([
          [1, 2],
          [3, 4],
        ])
      )
    ).toThrow();
  }
);
