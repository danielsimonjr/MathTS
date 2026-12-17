import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { expect, it } from 'vitest';
import { evaluate, matrix, mutualInformation, sparse } from '../../../dist/index.js';

it('returns the entropy of identical balanced binary labels in each matrix representation', () => {
  const labels = [0, 0, 1, 1];
  const row = [labels];
  const column = labels.map((value) => [value]);
  for (const input of [
    matrix(labels),
    matrix(row),
    sparse(column),
    DenseMatrix.fromArray(column),
    SparseMatrix.fromDense(DenseMatrix.fromArray(row)),
  ]) {
    expect(mutualInformation(input, input)).toBeCloseTo(Math.LN2, 14);
    expect(evaluate('mutualInformation(x, x)', { x: input })).toBeCloseTo(Math.LN2, 14);
  }
});

it('pairs observations by position for mixed vector representations', () => {
  const x = matrix([[0], [0], [1], [1]]);
  const y = new Float64Array([0, 1, 0, 1]);
  expect(mutualInformation(x, y)).toBe(0);
  expect(evaluate('mutualInformation(x, y)', { x, y })).toBe(0);
});

it('rejects tables and mismatched or empty label sequences', () => {
  const table = matrix([
    [0, 1],
    [2, 3],
  ]);
  expect(() => mutualInformation(table, table)).toThrow(/expected a vector/);
  expect(() => evaluate('mutualInformation(x, x)', { x: table })).toThrow(/expected a vector/);
  expect(() => mutualInformation(matrix([0]), [0, 1])).toThrow(/same length/);
  expect(() => mutualInformation(matrix([]), [])).toThrow(/empty input/);
});
