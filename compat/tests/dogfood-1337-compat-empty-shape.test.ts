/**
 * The compat arithmetic shims read the size of an operand from its nested data. A matrix with a
 * zero axis has the nested form `[]`, which gives no second axis, so:
 *  - a public CSR matrix of size 0 x 3 threw "DenseMatrix nested array must be a non-empty
 *    rectangular array of numbers" (the original #1278 message), and
 *  - a result of size 0 x 3 left the shim as the Array `[]`, which reads as a 0 x 0 matrix.
 * The size of an operand comes from `rows` and `cols` (public classes) or `size()` (bridge
 * classes), and a result with a zero axis stays a matrix, because an Array cannot hold it.
 */
import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as mathjs from 'mathjs';
import { create, all } from '../src/index.js';

type Fn = (...a: unknown[]) => unknown;
const m = create(all) as unknown as Record<string, Fn>;
const oracle = mathjs.create(mathjs.all) as unknown as Record<string, Fn>;

/** The type, storage, size and data of a result, for the comparison with mathjs. */
const shapeOf = (r: unknown): string => {
  const x = r as { storage(): string; size(): number[]; toArray(): unknown; type: string };
  return `${x.type} ${x.storage()} ${JSON.stringify(x.size())} ${JSON.stringify(x.toArray())}`;
};
/** {@link shapeOf} of what a call returns, or the class and message of what it throws. */
const outcomeOf = (run: () => unknown): string => {
  try {
    return shapeOf(run());
  } catch (error) {
    return `throws ${(error as Error).constructor.name}: ${(error as Error).message}`;
  }
};

const sizeOf = (r: unknown): unknown[] => {
  if (Array.isArray(r)) return ['Array', JSON.stringify(r)];
  const x = r as { size?: unknown; rows: number; cols: number };
  return typeof x.size === 'function' ? (x.size as () => number[])() : [x.rows, x.cols];
};
const dense = (r: number, c: number) => DenseMatrix.zeros(r, c);
const csr = (r: number, c: number) => SparseMatrix.fromDense(DenseMatrix.zeros(r, c));

describe('compat add, subtract and multiply keep the size of an empty matrix', () => {
  it.each([
    [0, 3],
    [3, 0],
    [0, 0],
  ])(
    'add and subtract of two public CSR %i x %i matrices do not throw and keep the size',
    (r, c) => {
      expect(sizeOf(m.add(csr(r, c), csr(r, c)))).toEqual([r, c]);
      expect(sizeOf(m.subtract(csr(r, c), csr(r, c)))).toEqual([r, c]);
    }
  );

  it.each([
    [0, 3],
    [3, 0],
  ])('add and subtract of two native dense %i x %i matrices give a matrix of that size', (r, c) => {
    expect(sizeOf(m.add(dense(r, c), dense(r, c)))).toEqual([r, c]);
    expect(sizeOf(m.subtract(dense(r, c), dense(r, c)))).toEqual([r, c]);
  });

  it('add of a 0 x 3 matrix and a scalar keeps the size', () => {
    expect(sizeOf(m.add(dense(0, 3), 1))).toEqual([0, 3]);
    expect(sizeOf(m.add(1, dense(0, 3)))).toEqual([0, 3]);
  });

  it('add of two bridge 0 x 3 matrices keeps the size', () => {
    expect(sizeOf(m.add(m.zeros(0, 3), m.zeros(0, 3)))).toEqual([0, 3]);
  });

  it('multiply of 0 x 2 and 2 x 0 is 0 x 0, and of 0 x 3 and 3 x 2 is 0 x 2', () => {
    expect(sizeOf(m.multiply(dense(0, 2), dense(2, 0)))).toEqual([0, 0]);
    expect(sizeOf(m.multiply(dense(0, 3), dense(3, 2)))).toEqual([0, 2]);
  });

  it('a non-empty result is the matrix that mathjs returns for the same data (#1853)', () => {
    const data = [
      [1, 2],
      [3, 4],
    ];
    const d22 = () => DenseMatrix.fromArray(data);
    expect(shapeOf(m.add(d22(), d22()))).toBe(
      shapeOf(oracle.add(oracle.matrix(data), oracle.matrix(data)))
    );
    expect(m.add([[1]], [[2]])).toEqual([[3]]);
  });

  it('the Array [] is still the 0 x 0 matrix', () => {
    expect(m.add([], [])).toEqual([]);
  });
});

// matrix(x, format) converted a native matrix through its nested data: a public CSR 0 x 3 matrix
// threw the #1278 TypeError on the way to dense, and a native 0 x 3 dense matrix became a 0 x 0
// sparse matrix. The conversion now takes the size of the source.
describe('compat matrix(x, format) keeps the size of a native matrix with a zero axis', () => {
  it.each([
    [0, 3],
    [3, 0],
    [0, 0],
  ])('%i x %i: CSR to dense and dense to sparse', (r, c) => {
    expect(sizeOf(m.matrix(csr(r, c), 'dense'))).toEqual([r, c]);
    expect(sizeOf(m.matrix(dense(r, c), 'sparse'))).toEqual([r, c]);
  });
});

// #1853: a native matrix operand of the arithmetic functions becomes the compat matrix of the
// same data, so divide, add, multiply and subtract give what mathjs gives for that data; inv
// and sqrtm keep the native class.
describe('compat divide of two native dense matrices follows mathjs', () => {
  it('0 x 0 and 2 x 2 operands', () => {
    for (const fn of ['add', 'multiply', 'subtract']) {
      expect(outcomeOf(() => m[fn](dense(0, 0), dense(0, 0)))).toBe(
        outcomeOf(() => oracle[fn](oracle.zeros(0, 0), oracle.zeros(0, 0)))
      );
    }
    // divide of two 0 x 0 matrices throws in mathjs (its `inv` rejects the size); the
    // compat `inv` returns the 0 x 0 matrix, for a compat operand as well. The native
    // operand takes the path of the compat matrix of the same data.
    expect(outcomeOf(() => m.divide(dense(0, 0), dense(0, 0)))).toBe(
      outcomeOf(() => m.divide(m.zeros(0, 0), m.zeros(0, 0)))
    );
    expect(m.inv(dense(0, 0)) instanceof DenseMatrix).toBe(true);
    expect(m.sqrtm(dense(0, 0)) instanceof DenseMatrix).toBe(true);
    const data = [
      [2, 1],
      [1, 3],
    ];
    const A = DenseMatrix.fromArray(data);
    const q = m.divide(A, A) as DenseMatrix;
    expect(shapeOf(q)).toBe(shapeOf(oracle.divide(oracle.matrix(data), oracle.matrix(data))));
    const got = q.toArray() as number[][];
    expect(got[0][0]).toBeCloseTo(1, 12);
    expect(got[0][1]).toBeCloseTo(0, 12);
    expect(got[1][1]).toBeCloseTo(1, 12);
  });
  it('a divisor that is not square throws a RangeError', () => {
    expect(() => m.divide(dense(2, 3), dense(2, 3))).toThrow(RangeError);
  });
  it('a scalar divisor keeps the typed function', () => {
    expect(m.divide(6, 3)).toBe(2);
  });
});

describe('compat square rule and freqz', () => {
  it('det of a native 0 x 3 matrix throws a RangeError (it was a plain Error)', () => {
    expect(() => m.det(dense(0, 3))).toThrow(RangeError);
    expect(() => m.det(dense(0, 3))).toThrow('Determinant requires a square matrix');
  });
  it('freqz of matrices that are not vectors throws a RangeError (mathjs throws too)', () => {
    expect(() => m.freqz(m.zeros(0, 3), m.zeros(3, 0))).toThrow(RangeError);
  });
});

// compat concat and diag of a native 0 x 0 matrix give []: the root result has the 1-D size [0]
// (mathjs parity, #1337), and a native DenseMatrix has no 1-D form, so the compat result is the
// Array of a vector of length 0. multiply keeps the 2-D size [0, 0] and so stays a matrix.
describe('compat concat and diag of a native 0 x 0 matrix', () => {
  it('give the empty vector []; multiply gives a 0 x 0 DenseMatrix', () => {
    expect(m.concat(dense(0, 0), dense(0, 0))).toEqual([]);
    expect(m.diag(dense(0, 0))).toEqual([]);
    expect(sizeOf(m.multiply(dense(0, 0), dense(0, 0)))).toEqual([0, 0]);
  });
});
