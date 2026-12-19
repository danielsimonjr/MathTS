import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { evaluate, fsolve, matrix, root } from '../../../src/index.js';

it.each(['fsolve', 'root'] as const)(
  '%s preserves the root vector orientation and storage',
  (name) => {
    const solve = { fsolve, root }[name];
    const residual = ([x, y]: number[]) => [x - 1, y - 2];
    const row = DenseMatrix.fromArray([[3, 4]]);
    const column = SparseMatrix.fromDense(DenseMatrix.fromArray([[3], [4]]));
    for (const [guess, expected] of [
      [matrix([3, 4]), [1, 2]],
      [row, [[1, 2]]],
      [column, [[1], [2]]],
    ] as const) {
      for (const result of [
        solve(residual, guess),
        evaluate(name + '(residual, guess)', { residual, guess }),
      ]) {
        if (typeof result !== 'object' || result === null) throw new TypeError('Expected a matrix');
        expect(result.constructor).toBe(guess.constructor);
        const values = result.toArray();
        expect(values.flat()).toHaveLength(2);
        expect(values.flat()[0]).toBeCloseTo(1, 9);
        expect(values.flat()[1]).toBeCloseTo(2, 9);
        expect(values.map((v) => (Array.isArray(v) ? v.length : 0))).toEqual(
          expected.map((v) => (Array.isArray(v) ? v.length : 0))
        );
      }
    }
    expect(() =>
      solve(
        residual,
        DenseMatrix.fromArray([
          [1, 2],
          [3, 4],
        ])
      )
    ).toThrow();
  }
);
