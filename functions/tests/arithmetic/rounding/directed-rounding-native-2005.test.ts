import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { describe, expect, it } from 'vitest';
import { ceil, evaluate, fix, floor, matrix, sparse } from '../../../src/index.js';

const cases = [
  [
    'ceil',
    ceil,
    [
      [1.3, 0],
      [-1.2, 2],
    ],
    [
      [2, 1.3],
      [1.26, 2],
    ],
  ],
  [
    'floor',
    floor,
    [
      [1.2, 0],
      [-1.3, 2],
    ],
    [
      [1, 1.2],
      [1.25, 1],
    ],
  ],
  [
    'fix',
    fix,
    [
      [1.2, 0],
      [-1.2, 2],
    ],
    [
      [1, 1.2],
      [1.25, 1],
    ],
  ],
] as const;

describe.each(cases)(
  'native %s with precision operands (#2005)',
  (name, round, expected, reverse) => {
    it.each([
      [DenseMatrix, (value: DenseMatrix) => value],
      [SparseMatrix, SparseMatrix.fromDense],
    ] as const)('preserves storage in both argument positions', (Matrix, make) => {
      const values = make(
        DenseMatrix.fromArray([
          [1.257, 0],
          [-1.257, 2],
        ])
      );
      const digits = make(
        DenseMatrix.fromArray([
          [0, 1],
          [2, 0],
        ])
      );

      for (const result of [round(values, 1), evaluate(`${name}(values, 1)`, { values })]) {
        expect(result).toBeInstanceOf(Matrix);
        expect((result as DenseMatrix | SparseMatrix).toArray()).toEqual(expected);
      }
      for (const result of [round(1.257, digits), evaluate(`${name}(1.257, digits)`, { digits })]) {
        expect(result).toBeInstanceOf(Matrix);
        expect((result as DenseMatrix | SparseMatrix).toArray()).toEqual(reverse);
      }
      expect(values.toArray()).toEqual([
        [1.257, 0],
        [-1.257, 2],
      ]);
    });

    it('keeps boxed inputs and preserves the sparse zero and precision rules', () => {
      expect(round(matrix([[1.257]]), 1)).toMatchObject({ type: 'DenseMatrix' });
      expect(round(sparse([[1.257]]), 1)).toMatchObject({ type: 'SparseMatrix' });
      const values = SparseMatrix.fromDense(DenseMatrix.fromArray([[0, 2.34]]));
      expect((round(values, NaN) as SparseMatrix).toArray()).toEqual([[0, NaN]]);
      expect(() => round(values, 16)).toThrow(RangeError);
      expect(() => evaluate(`${name}(values, NaN)`, { values })).toThrow(RangeError);
      const digits = SparseMatrix.fromDense(DenseMatrix.fromArray([[0, 1, 15]]));
      expect((round(-1e-16, digits) as SparseMatrix).toArray()).toEqual([[0, 0, 0]]);

      const empty = DenseMatrix.zeros(0, 3);
      const result = round(empty, 16) as DenseMatrix;
      expect(result).toBeInstanceOf(DenseMatrix);
      expect(result.shape).toEqual([0, 3]);
    });
  }
);
