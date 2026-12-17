import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  evaluate,
  matrix,
  setCartesian,
  setDifference,
  setDistinct,
  setIntersect,
  setSymDifference,
  setUnion,
  sparse,
} from '../../../dist/index.js';

const operations = { setCartesian, setDifference, setIntersect, setSymDifference, setUnion };
const left = [[2, 0, 2]];
const right = [[3, 2]];
const expected = {
  setCartesian: [
    [0, 2],
    [0, 3],
    [2, 2],
    [2, 3],
    [2, 2],
    [2, 3],
  ],
  setDifference: [0, 2],
  setIntersect: [2],
  setSymDifference: [0, 2, 3],
  setUnion: [0, 2, 2, 3],
};

const dense = (data: number[][]) => DenseMatrix.fromArray(data);
const compressed = (data: number[][]) => SparseMatrix.fromDense(dense(data));
const representations = [(data: number[][]) => data, matrix, sparse, dense, compressed] as const;

describe('native set result families', () => {
  it.each(Object.keys(operations) as (keyof typeof operations)[])(
    '%s preserves values, order, and the family of the first matrix operand',
    (name) => {
      for (const makeLeft of representations) {
        for (const makeRight of representations) {
          const a = makeLeft(left);
          const b = makeRight(right);
          const owner = Array.isArray(a) ? b : a;
          const values = expected[name];
          for (const result of [operations[name](a, b), evaluate(name + '(a,b)', { a, b })]) {
            if (Array.isArray(owner)) {
              expect(result).toEqual(values);
            } else if (owner instanceof DenseMatrix || owner instanceof SparseMatrix) {
              expect(result?.constructor).toBe(owner.constructor);
              const native = result as DenseMatrix | SparseMatrix;
              expect([native.rows, native.cols]).toEqual([
                values.length,
                name === 'setCartesian' ? 2 : 1,
              ]);
              expect(native.toArray()).toEqual(
                name === 'setCartesian' ? values : values.map((x) => [x])
              );
            } else {
              expect(result?.constructor).toBe(matrix([]).constructor);
              expect((result as ReturnType<typeof matrix>).toArray()).toEqual(values);
            }
          }
        }
      }
    }
  );

  it('keeps native sparse and dense shapes for distinct values and empty results', () => {
    for (const make of [dense, compressed]) {
      const a = make(left);
      for (const distinct of [setDistinct(a), evaluate('setDistinct(a)', { a })]) {
        expect(distinct?.constructor).toBe(a.constructor);
        expect((distinct as DenseMatrix | SparseMatrix).toArray()).toEqual([[0], [2]]);
      }
      for (const [result, width] of [
        [setDifference(a, a), 1],
        [setCartesian(a, []), 2],
      ] as const) {
        expect(result.constructor).toBe(a.constructor);
        const native = result as DenseMatrix | SparseMatrix;
        expect([native.rows, native.cols]).toEqual([0, width]);
      }
    }
  });

  it('preserves non-number entries from mixed inputs in a boxed matrix', () => {
    const a = dense([[1]]);
    expect((setCartesian(a, ['2']) as ReturnType<typeof matrix>).toArray()).toEqual([[1, '2']]);
    expect((setUnion(a, [2n]) as ReturnType<typeof matrix>).toArray()).toEqual([1, 2n]);
  });
});
