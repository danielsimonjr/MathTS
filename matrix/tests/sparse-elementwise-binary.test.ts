import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '../src/index.js';
import { adaptSparseElementwiseBinary } from '../src/sparse-elementwise-binary.js';

it('evaluates structural zeros for both matrix operands and in both scalar positions', () => {
  const toDense = (data: unknown) => new DenseMatrix(data as number[][]);
  const toSparse = (data: unknown) => SparseMatrix.fromDense(toDense(data));
  const subtract = adaptSparseElementwiseBinary(
    (left, right) => {
      if (left instanceof DenseMatrix) {
        return right instanceof DenseMatrix
          ? left.subtract(right)
          : left.map((value) => value - (right as number));
      }
      if (right instanceof DenseMatrix) return right.map((value) => (left as number) - value);
      return (left as number) - (right as number);
    },
    {
      toDense,
      toSparse,
      isScalar: (value) => typeof value === 'number',
      isZero: (value) => value === 0,
    }
  );

  const left = toSparse([[0, 2]]);
  const right = toSparse([[1, 0]]);
  const combined = subtract(left, right);
  expect(combined).toBeInstanceOf(SparseMatrix);
  expect((combined as SparseMatrix).toArray()).toEqual([[-1, 2]]);
  expect(subtract(left, 0)).toBeInstanceOf(SparseMatrix);
  expect(subtract(0, left)).toBeInstanceOf(SparseMatrix);

  const shiftedLeft = subtract(left, 1);
  const shiftedRight = subtract(1, left);
  expect(shiftedLeft).toBeInstanceOf(DenseMatrix);
  expect(shiftedRight).toBeInstanceOf(DenseMatrix);
  expect((shiftedLeft as DenseMatrix).toArray()).toEqual([[-1, 1]]);
  expect((shiftedRight as DenseMatrix).toArray()).toEqual([[1, -1]]);
});
