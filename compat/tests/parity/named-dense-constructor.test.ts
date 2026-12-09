import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

type DenseResult = {
  size(): number[];
  datatype(): string | undefined;
  toJSON(): unknown;
};
const oracle = mathjs as unknown as { DenseMatrix: new (...args: unknown[]) => DenseResult };

it('constructs named DenseMatrix values with MathJS shape and serialization', () => {
  const values = [
    new DenseMatrix(),
    new DenseMatrix(null),
    new DenseMatrix([]),
    new DenseMatrix([1, 2]),
    new DenseMatrix([[1, 2]], 'number'),
    new DenseMatrix([[true, false]]),
    new DenseMatrix([[[1, 2]]]),
    new DenseMatrix({ data: [], size: [0, 2], datatype: 'number' }),
  ];
  const expected = [
    new oracle.DenseMatrix(),
    new oracle.DenseMatrix(null),
    new oracle.DenseMatrix([]),
    new oracle.DenseMatrix([1, 2]),
    new oracle.DenseMatrix([[1, 2]], 'number'),
    new oracle.DenseMatrix([[true, false]]),
    new oracle.DenseMatrix([[[1, 2]]]),
    new oracle.DenseMatrix({ data: [], size: [0, 2], datatype: 'number' }),
  ];

  for (const [index, value] of values.entries()) {
    expect(value).toBeInstanceOf(DenseMatrix);
    expect(value.size()).toEqual(expected[index].size());
    expect(value.datatype()).toEqual(expected[index].datatype());
    expect(value.toJSON()).toEqual(expected[index].toJSON());
  }
});

it('rejects a numeric datatype the way mathjs does and keeps static factories', () => {
  expect(() => new DenseMatrix(1, 2, [1, 2])).toThrow(/Invalid datatype/);
  const value = DenseMatrix.fromArray([[1, 2]]);
  expect(value).toBeInstanceOf(DenseMatrix);
  expect(value.toArray()).toEqual([[1, 2]]);
});

it('passes a named dense value to the native sparse static converter', () => {
  const sparse = SparseMatrix.fromDense(new DenseMatrix([[0, 0.01, 3]]), 0.1);
  expect(sparse.toArray()).toEqual([[0, 0, 3]]);
});

it('reconstructs MathJS and native matrices through the named static methods', () => {
  const dense = {
    mathjs: 'DenseMatrix' as const,
    data: [[1, 2]],
    size: [1, 2],
    datatype: 'number',
  };
  const sparse = {
    mathjs: 'SparseMatrix' as const,
    values: [2],
    index: [0],
    ptr: [0, 1],
    size: [1, 1],
    datatype: 'number',
  };
  const denseValue = DenseMatrix.fromJSON(dense);
  const sparseValue = SparseMatrix.fromJSON(sparse);
  expect(denseValue.size()).toEqual([1, 2]);
  expect(sparseValue.size()).toEqual([1, 1]);
  expect(denseValue.toJSON()).toEqual(dense);
  expect(sparseValue.toJSON()).toEqual(sparse);
  const nativeDense = DenseMatrix.fromArray([[1, 2]]).toJSON();
  const nativeSparse = SparseMatrix.fromDense(DenseMatrix.fromArray([[0, 2]])).toJSON();
  expect(DenseMatrix.fromJSON(nativeDense).toJSON()).toEqual(nativeDense);
  expect(SparseMatrix.fromJSON(nativeSparse).toJSON()).toEqual(nativeSparse);
});
