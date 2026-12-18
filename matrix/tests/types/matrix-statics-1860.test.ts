import { describe, it, expect } from 'vitest';
import { DenseMatrix, SparseMatrix } from '../../src/index.js';

/**
 * #1860 (native parity work package 9): the statics `diagonal` and `fromJSON` of mathjs
 * `DenseMatrix` / `SparseMatrix`, and the JSON form (`toJSON`) they read. The matrix package
 * stores Float64 numbers, so these are the number forms; `reviver` of functions revives a matrix
 * of BigNumbers, Fractions or Complex values.
 */
describe('DenseMatrix.diagonal (#1860)', () => {
  it('builds an m x n matrix with a scalar on the main diagonal', () => {
    expect(DenseMatrix.diagonal([2, 3], 5).toArray()).toEqual([
      [5, 0, 0],
      [0, 5, 0],
    ]);
  });

  it('places an array of values on the k-th diagonal, with a default elsewhere', () => {
    expect(DenseMatrix.diagonal([3, 3], [1, 2], 1, -1).toArray()).toEqual([
      [-1, 1, -1],
      [-1, -1, 2],
      [-1, -1, -1],
    ]);
    expect(DenseMatrix.diagonal([3, 2], [7, 8], -1).toArray()).toEqual([
      [0, 0],
      [7, 0],
      [0, 8],
    ]);
  });

  it('reads the values of a matrix', () => {
    const values = new DenseMatrix([4, 5]);
    expect(DenseMatrix.diagonal([2, 2], values).toArray()).toEqual([
      [4, 0],
      [0, 5],
    ]);
  });

  it('a diagonal outside the matrix leaves only the default', () => {
    expect(DenseMatrix.diagonal([2, 2], 9, 5).toArray()).toEqual([
      [0, 0],
      [0, 0],
    ]);
  });

  it('rejects a bad size, a non-integer k and a value array of the wrong length', () => {
    expect(() => DenseMatrix.diagonal([2], 1)).toThrow(TypeError);
    expect(() => DenseMatrix.diagonal([2, -1], 1)).toThrow(TypeError);
    expect(() => DenseMatrix.diagonal([2, 2], 1, 0.5)).toThrow(TypeError);
    expect(() => DenseMatrix.diagonal([3, 3], [1, 2])).toThrow(RangeError);
  });
});

describe('SparseMatrix.diagonal (#1860)', () => {
  it('stores only the non-zero diagonal entries', () => {
    const m = SparseMatrix.diagonal([3, 4], [1, 0, 3], 1);
    expect(m.toArray()).toEqual([
      [0, 1, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 3],
    ]);
    expect(m.nnz).toBe(2);
  });

  it('stores a non-zero default value everywhere off the diagonal', () => {
    const m = SparseMatrix.diagonal([2, 2], 1, 0, 2);
    expect(m.toArray()).toEqual([
      [1, 2],
      [2, 1],
    ]);
    expect(m.nnz).toBe(4);
  });
});

describe('DenseMatrix JSON (#1860)', () => {
  it('toJSON has the mathjs layout under the type key', () => {
    const json = new DenseMatrix([
      [1, 2],
      [3, 4],
    ]).toJSON();
    expect(json).toEqual({
      mathts: 'DenseMatrix',
      data: [
        [1, 2],
        [3, 4],
      ],
      size: [2, 2],
    });
    expect(new DenseMatrix([1, 2, 3]).toJSON()).toEqual({
      mathts: 'DenseMatrix',
      data: [1, 2, 3],
      size: [3],
    });
  });

  it('fromJSON round-trips through JSON text, 2-D and 1-D', () => {
    const a = new DenseMatrix([
      [1.5, -2],
      [0, 1e-300],
    ]);
    const back = DenseMatrix.fromJSON(JSON.parse(JSON.stringify(a)));
    expect(back).toBeInstanceOf(DenseMatrix);
    expect(back.toArray()).toEqual(a.toArray());
    expect(back.shape).toEqual([2, 2]);
    const v = DenseMatrix.fromJSON(JSON.parse(JSON.stringify(new DenseMatrix([1, 2]))));
    expect(v.shape).toEqual([2]);
    expect(v.toFlatArray()).toEqual([1, 2]);
  });

  it('fromJSON reads the mathjs key and a view (slice) serialises its own entries', () => {
    expect(
      DenseMatrix.fromJSON({ mathjs: 'DenseMatrix', data: [[1, 2]], size: [1, 2] }).toArray()
    ).toEqual([[1, 2]]);
    const big = new DenseMatrix([
      [1, 2, 3],
      [4, 5, 6],
    ]);
    const view = big.slice({ rowStart: 1, colStart: 1 });
    expect(view.toJSON()).toEqual({ mathts: 'DenseMatrix', data: [[5, 6]], size: [1, 2] });
  });

  it('fromJSON reads the replacer form of a non-finite number', () => {
    const m = DenseMatrix.fromJSON({
      data: [
        [
          { mathts: 'number', value: 'NaN' },
          { mathjs: 'number', value: '-Infinity' },
        ],
      ],
      size: [1, 2],
    });
    expect(m.get(0, 0)).toBeNaN();
    expect(m.get(0, 1)).toBe(-Infinity);
  });

  it('fromJSON rejects non-numeric data, another type and a size that does not fit', () => {
    expect(() =>
      DenseMatrix.fromJSON({ data: [[{ mathts: 'Fraction', n: 1, d: 3 }]], size: [1, 1] })
    ).toThrow(/reviver/);
    expect(() =>
      DenseMatrix.fromJSON({ mathts: 'SparseMatrix', data: [[1]], size: [1, 1] })
    ).toThrow(TypeError);
    expect(() => DenseMatrix.fromJSON({ data: [[1, 2]], size: [2, 1] })).toThrow(TypeError);
    expect(() => DenseMatrix.fromJSON({ data: [[[1]]], size: [1, 1, 1] })).toThrow(TypeError);
  });
});

describe('SparseMatrix JSON (#1860)', () => {
  it('toJSON has the mathjs CSC layout (values, index, ptr by column)', () => {
    const m = SparseMatrix.fromDense(
      new DenseMatrix([
        [1, 0, 2],
        [0, 3, 0],
      ])
    );
    expect(m.toJSON()).toEqual({
      mathts: 'SparseMatrix',
      values: [1, 3, 2],
      index: [0, 1, 0],
      ptr: [0, 1, 2, 3],
      size: [2, 3],
    });
  });

  it('fromJSON round-trips through JSON text', () => {
    const m = SparseMatrix.fromDense(
      new DenseMatrix([
        [0, 4, 0],
        [5, 0, 6],
        [0, 0, 0],
      ])
    );
    const back = SparseMatrix.fromJSON(JSON.parse(JSON.stringify(m)));
    expect(back).toBeInstanceOf(SparseMatrix);
    expect(back.toArray()).toEqual(m.toArray());
    expect(back.nnz).toBe(3);
  });

  it('fromJSON reads the mathjs JSON of a sparse matrix', () => {
    // mathjs 15.3.0: JSON.stringify(math.sparse([[1, 0], [0, 2]]))
    const back = SparseMatrix.fromJSON({
      mathjs: 'SparseMatrix',
      values: [1, 2],
      index: [0, 1],
      ptr: [0, 1, 2],
      size: [2, 2],
    });
    expect(back.toArray()).toEqual([
      [1, 0],
      [0, 2],
    ]);
  });

  it('fromJSON rejects a pattern matrix and a malformed CSC', () => {
    expect(() =>
      SparseMatrix.fromJSON({ values: undefined, index: [0], ptr: [0, 1], size: [1, 1] })
    ).toThrow(TypeError);
    expect(() =>
      SparseMatrix.fromJSON({ values: [1], index: [3], ptr: [0, 1], size: [1, 1] })
    ).toThrow(RangeError);
    expect(() =>
      SparseMatrix.fromJSON({ values: [1], index: [0], ptr: [0, 1, 1], size: [1, 1] })
    ).toThrow(TypeError);
  });
});
