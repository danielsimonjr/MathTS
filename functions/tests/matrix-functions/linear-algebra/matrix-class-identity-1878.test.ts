/**
 * #1878: the two native matrix families. `matrix()` / `sparse()` return the boxed classes of
 * the function layer; `@danielsimonjr/mathts-matrix` exports `DenseMatrix` / `SparseMatrix`.
 * The public predicates are true for both, every function accepts both, and a function returns
 * a matrix in the class of its argument, so a `matrix()` argument gives a `matrix()` result.
 */
import { describe, it, expect } from 'vitest';
import {
  matrix,
  sparse,
  isMatrix,
  isDenseMatrix,
  isSparseMatrix,
  isCollection,
  matrixLogm,
  matrixSqrtm,
  add,
  multiply,
  det,
  fix,
  ceil,
  fftshift,
} from '../../../src/index.js';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';

const BoxedDense = (matrix([1]) as object).constructor;
const BoxedSparse = (sparse([[1]]) as object).constructor;
const rows = (m: unknown): number[][] => (m as { toArray(): number[][] }).toArray();

describe('#1878 the public predicates are true for both matrix families', () => {
  const cases: ReadonlyArray<readonly [string, unknown, boolean, boolean]> = [
    ['matrix()', matrix([[1, 2]]), true, false],
    ['sparse()', sparse([[1, 0]]), false, true],
    ['DenseMatrix.diagonal', DenseMatrix.diagonal([2, 2], [1, 2]), true, false],
    [
      'DenseMatrix.fromJSON',
      DenseMatrix.fromJSON(DenseMatrix.fromArray([[1]]).toJSON()),
      true,
      false,
    ],
    ['SparseMatrix.diagonal', SparseMatrix.diagonal([2, 3], 1, 1), false, true],
    [
      'SparseMatrix.fromJSON',
      SparseMatrix.fromJSON(SparseMatrix.diagonal([2, 2], 1).toJSON()),
      false,
      true,
    ],
  ];
  for (const [label, m, dense, sparseKind] of cases) {
    it(label, () => {
      expect(isMatrix(m)).toBe(true);
      expect(isCollection(m)).toBe(true);
      expect(isDenseMatrix(m)).toBe(dense);
      expect(isSparseMatrix(m)).toBe(sparseKind);
    });
  }

  it('is false for other values', () => {
    for (const v of [[1, 2], 3, 'm', null, { rows: 1, cols: 1 }]) {
      expect(isMatrix(v)).toBe(false);
      expect(isDenseMatrix(v)).toBe(false);
      expect(isSparseMatrix(v)).toBe(false);
    }
    expect(isCollection([1, 2])).toBe(true);
  });
});

describe('#1878 matrixLogm / matrixSqrtm return a matrix in the class of the argument', () => {
  it('a matrix() argument gives a matrix() result', () => {
    // log of diag(e, e^2) is diag(1, 2); sqrt of diag(4, 9) is diag(2, 3).
    const L = matrixLogm(
      matrix([
        [Math.E, 0],
        [0, Math.E ** 2],
      ]) as never
    );
    expect(L).toBeInstanceOf(BoxedDense);
    expect(isMatrix(L)).toBe(true);
    expect(rows(L)[0]![0]).toBeCloseTo(1, 14);
    expect(rows(L)[1]![1]).toBeCloseTo(2, 14);
    const S = matrixSqrtm(
      matrix([
        [4, 0],
        [0, 9],
      ]) as never
    );
    expect(S).toBeInstanceOf(BoxedDense);
    expect(rows(S)).toEqual([
      [2, 0],
      [0, 3],
    ]);
  });

  it('a sparse() argument gives a sparse() result', () => {
    const S = matrixSqrtm(
      sparse([
        [4, 0],
        [0, 9],
      ]) as never
    );
    expect(S).toBeInstanceOf(BoxedSparse);
    expect(rows(S)).toEqual([
      [2, 0],
      [0, 3],
    ]);
  });

  it('a matrix-package argument keeps its class', () => {
    const S = matrixSqrtm(
      DenseMatrix.fromArray([
        [4, 0],
        [0, 9],
      ]) as never
    );
    expect(S).toBeInstanceOf(DenseMatrix);
    expect(isMatrix(S)).toBe(true);
  });

  it('the 0 x 0 matrix', () => {
    const S = matrixSqrtm(matrix([]) as never) as { size(): number[] };
    expect(S).toBeInstanceOf(BoxedDense);
  });
});

describe('#1878 functions accept a matrix-package matrix', () => {
  it('arithmetic and decompositions', () => {
    const A = DenseMatrix.fromArray([
      [4, 1],
      [1, 3],
    ]);
    expect(rows(add(A as never, 1))).toEqual([
      [5, 2],
      [2, 4],
    ]);
    expect(rows(multiply(A as never, A as never))).toEqual([
      [17, 7],
      [7, 10],
    ]);
    expect(det(A as never)).toBeCloseTo(11, 12);
  });

  it('matrix() copies a matrix-package matrix into its own class', () => {
    const A = DenseMatrix.fromArray([
      [4.25, 1],
      [1, 3],
    ]);
    const m = matrix(A as never);
    expect(m).toBeInstanceOf(BoxedDense);
    expect(rows(m)).toEqual(A.toArray());
    expect(matrix(A as never, 'sparse')).toBeInstanceOf(BoxedSparse);
    const S = SparseMatrix.diagonal([2, 2], [1, 2]);
    expect(rows(matrix(S as never))).toEqual([
      [1, 0],
      [0, 2],
    ]);
    expect(matrix(S as never)).toBeInstanceOf(BoxedSparse);
  });

  it('the factory forms of the public functions (a decimal count) and the fft helpers', () => {
    const A = DenseMatrix.fromArray([
      [4.25, -1.75],
      [1, 3],
    ]);
    // fix(A, 0) overflowed the stack: the factory implementation read the boxed layout.
    expect(rows(fix(A as never, 0))).toEqual([
      [4, -1],
      [1, 3],
    ]);
    expect(rows(ceil(A as never, 0))).toEqual([
      [5, -1],
      [1, 3],
    ]);
    expect(fftshift(DenseMatrix.fromArray([[1, 2, 3, 4]])).toArray()).toEqual(
      fftshift(matrix([[1, 2, 3, 4]]) as never).toArray()
    );
  });
});
