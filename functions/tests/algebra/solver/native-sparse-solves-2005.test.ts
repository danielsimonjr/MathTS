import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  complex,
  evaluate,
  fraction,
  lsolve,
  lusolve,
  matrix,
  sparse,
  usolve,
} from '../../../dist/index.js';

const operations = { lsolve, usolve, lusolve };
const cases = [
  {
    name: 'lsolve',
    rows: [
      [2, 0],
      [3, 4],
    ],
    rhs: [4, 2],
    options: [],
  },
  {
    name: 'usolve',
    rows: [
      [2, 3],
      [0, 4],
    ],
    rhs: [1, -4],
    options: [],
  },
  {
    name: 'lusolve',
    rows: [
      [0, 4],
      [2, 3],
    ],
    rhs: [-4, 1],
    options: [],
  },
  {
    name: 'lusolve',
    rows: [
      [0, 4],
      [2, 3],
    ],
    rhs: [-4, 1],
    options: [1, 1],
  },
] as const;

function run(name: keyof typeof operations, a: unknown, b: unknown, options: readonly number[]) {
  const args = options.length ? 'a,b,1,1' : 'a,b';
  return [operations[name](a, b, ...options), evaluate(name + '(' + args + ')', { a, b })];
}

describe('native sparse coefficient solves', () => {
  it.each(cases)(
    '$name with options $options returns its numeric solution as a native dense column',
    ({ name, rows, rhs, options }) => {
      const data = rows.map((r) => [...r]);
      const a = SparseMatrix.fromDense(DenseMatrix.fromArray(data));
      const rhsRows = rhs.map((v) => [v]);
      const denseRhs = DenseMatrix.fromArray(rhsRows);
      for (const b of [rhs, denseRhs, SparseMatrix.fromDense(denseRhs)]) {
        for (const result of run(name, a, b, options)) {
          expect(result).toBeInstanceOf(DenseMatrix);
          const x = result as DenseMatrix;
          expect([x.rows, x.cols]).toEqual([2, 1]);
          expect(x.toArray()).toEqual([[2], [-1]]);
          expect(data.map(([l, r]) => l * x.get(0, 0) + r * x.get(1, 0))).toEqual(rhs);
        }
      }
      for (const [coefficient, b] of [
        [sparse(data), rhs],
        [a, matrix(rhsRows)],
        [a, sparse(rhsRows)],
      ]) {
        for (const result of run(name, coefficient, b, options)) {
          expect(result).toBeInstanceOf(matrix([]).constructor);
          expect((result as ReturnType<typeof matrix>).toArray()).toEqual([[2], [-1]]);
        }
      }
    }
  );

  it.each(cases)(
    '$name preserves empty shapes, exact solutions and signed zero',
    ({ name, options }) => {
      const empty = SparseMatrix.fromCOO(0, 0, []);
      for (const result of run(name, empty, [], options)) {
        expect(result).toBeInstanceOf(DenseMatrix);
        const x = result as DenseMatrix;
        expect([x.rows, x.cols]).toEqual([0, 1]);
      }
      const a = SparseMatrix.fromCOO(1, 1, [{ row: 0, col: 0, value: 2 }]);
      for (const result of run(name, a, [fraction(1, 3)], options)) {
        expect(result).toBeInstanceOf(matrix([]).constructor);
        expect((result as ReturnType<typeof matrix>).toArray()).toEqual([[fraction(1, 6)]]);
      }
      for (const result of run(name, a, [complex(2, 4)], options)) {
        expect(result).toBeInstanceOf(matrix([]).constructor);
        expect((result as ReturnType<typeof matrix>).toArray()).toEqual([[complex(1, 2)]]);
      }
      for (const result of run(name, a, [-Number.MIN_VALUE], options)) {
        expect(result).toBeInstanceOf(DenseMatrix);
        expect((result as DenseMatrix).get(0, 0)).toBe(-0);
      }
    }
  );
});
