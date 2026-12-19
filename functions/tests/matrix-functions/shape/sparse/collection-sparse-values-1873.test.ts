import { runtimeFunctions } from '../../../arithmetic/runtime-dispatch.js';
/**
 * Numerical evidence for the C07 sparse-adapter functions in #1873.
 *
 * This suite checks values and shapes only. Matrix result-class ownership is intentionally left to
 * #2005, while each direct and expression route is exercised independently.
 */
import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as native from '../../../../dist/index.js';

const api = runtimeFunctions(native);

const plain = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === 'object' && 'toArray' in value) {
    const toArray = (value as { toArray?: () => unknown }).toArray;
    if (typeof toArray === 'function') return plain(toArray.call(value));
  }
  return value;
};

function expression(name: string, args: unknown[]): unknown {
  const scope = Object.fromEntries(args.map((value, i) => [`v${i}`, value]));
  return api.evaluate(`${name}(${args.map((_, i) => `v${i}`).join(',')})`, scope);
}

const sparseMatrix = api.sparse;
const matrixSparse = (data: number[][]): unknown =>
  SparseMatrix.fromDense(DenseMatrix.fromArray(data));

describe('native sparse-adapter values (#1873)', () => {
  it('matches direct numerical values and shapes', () => {
    expect(plain(api.concat(sparseMatrix([[1, 2]]), sparseMatrix([[3, 4]])))).toEqual([
      [1, 2, 3, 4],
    ]);
    expect(api.corr(sparseMatrix([1, 2, 3]), [1, 2, 4])).toBeCloseTo(0.9819805060619659, 14);
    expect(plain(api.diff(sparseMatrix([1, 4, 9])))).toEqual([[3], [5]]);
    expect(plain(api.gcd(sparseMatrix([6, 9]), 3))).toEqual([[3], [3]]);
    expect(plain(api.kron(sparseMatrix([[1, 2]]), [[3], [4]]))).toEqual([
      [3, 6],
      [4, 8],
    ]);

    const diagonal = sparseMatrix([
      [1, 0],
      [0, 2],
    ]);
    const identity = sparseMatrix([
      [1, 0],
      [0, 1],
    ]);
    expect(plain(api.lyap(diagonal, identity))).toEqual([
      [-0.5, 0],
      [0, -0.25],
    ]);
    expect(plain(api.pow(diagonal, 2))).toEqual([
      [1, 0],
      [0, 4],
    ]);
    expect(
      plain(
        api.sqrtm(
          sparseMatrix([
            [4, 0],
            [0, 9],
          ])
        )
      )
    ).toEqual([
      [2, 0],
      [0, 3],
    ]);
    expect(plain(api.sylvester(diagonal, diagonal, identity))).toEqual([
      [0.5, 0],
      [0, 0.25],
    ]);
  });

  it('preserves the same numerical values and shapes through expressions', () => {
    expect(plain(expression('concat', [sparseMatrix([[1, 2]]), sparseMatrix([[3, 4]])]))).toEqual([
      [1, 2, 3, 4],
    ]);
    expect(expression('corr', [sparseMatrix([1, 2, 3]), [1, 2, 4]])).toBeCloseTo(
      0.9819805060619659,
      14
    );
    expect(plain(expression('diff', [sparseMatrix([1, 4, 9])]))).toEqual([[3], [5]]);
    expect(plain(expression('gcd', [sparseMatrix([6, 9]), 3]))).toEqual([[3], [3]]);
    expect(plain(expression('kron', [sparseMatrix([[1, 2]]), [[3], [4]]]))).toEqual([
      [3, 6],
      [4, 8],
    ]);

    const diagonal = sparseMatrix([
      [1, 0],
      [0, 2],
    ]);
    const identity = sparseMatrix([
      [1, 0],
      [0, 1],
    ]);
    expect(plain(expression('lyap', [diagonal, identity]))).toEqual([
      [-0.5, 0],
      [0, -0.25],
    ]);
    expect(plain(expression('pow', [diagonal, 2]))).toEqual([
      [1, 0],
      [0, 4],
    ]);
    expect(
      plain(
        expression('sqrtm', [
          sparseMatrix([
            [4, 0],
            [0, 9],
          ]),
        ])
      )
    ).toEqual([
      [2, 0],
      [0, 3],
    ]);
    expect(plain(expression('sylvester', [diagonal, diagonal, identity]))).toEqual([
      [0.5, 0],
      [0, 0.25],
    ]);
  });

  it('also accepts matrix-package SparseMatrix operands directly', () => {
    const row = matrixSparse([[1, 2, 3]]);
    const column = matrixSparse([[1], [2], [3]]);
    const diagonal = matrixSparse([
      [1, 0],
      [0, 2],
    ]);
    const identity = matrixSparse([
      [1, 0],
      [0, 1],
    ]);

    expect(plain(api.concat(row, row))).toEqual([[1, 2, 3, 1, 2, 3]]);
    expect(api.corr(column, [1, 2, 4])).toBeCloseTo(0.9819805060619659, 14);
    expect(plain(api.diff(column))).toEqual([[1], [1]]);
    expect(plain(api.gcd(matrixSparse([[6], [9]]), 3))).toEqual([[3], [3]]);
    expect(plain(api.kron(row, [[3], [4]]))).toEqual([
      [3, 6, 9],
      [4, 8, 12],
    ]);
    expect(plain(api.lyap(diagonal, identity))).toEqual([
      [-0.5, 0],
      [0, -0.25],
    ]);
    expect(plain(api.pow(diagonal, 2))).toEqual([
      [1, 0],
      [0, 4],
    ]);
    expect(
      plain(
        api.sqrtm(
          matrixSparse([
            [4, 0],
            [0, 9],
          ])
        )
      )
    ).toEqual([
      [2, 0],
      [0, 3],
    ]);
    expect(plain(api.sylvester(diagonal, diagonal, identity))).toEqual([
      [0.5, 0],
      [0, 0.25],
    ]);
  });

  it('accepts matrix-package SparseMatrix operands through expressions', () => {
    const row = matrixSparse([[1, 2, 3]]);
    const column = matrixSparse([[1], [2], [3]]);
    const diagonal = matrixSparse([
      [1, 0],
      [0, 2],
    ]);
    const identity = matrixSparse([
      [1, 0],
      [0, 1],
    ]);

    expect(plain(expression('concat', [row, row]))).toEqual([[1, 2, 3, 1, 2, 3]]);
    expect(expression('corr', [column, [1, 2, 4]])).toBeCloseTo(0.9819805060619659, 14);
    expect(plain(expression('diff', [column]))).toEqual([[1], [1]]);
    expect(plain(expression('gcd', [matrixSparse([[6], [9]]), 3]))).toEqual([[3], [3]]);
    expect(plain(expression('kron', [row, [[3], [4]]]))).toEqual([
      [3, 6, 9],
      [4, 8, 12],
    ]);
    expect(plain(expression('lyap', [diagonal, identity]))).toEqual([
      [-0.5, 0],
      [0, -0.25],
    ]);
    expect(plain(expression('pow', [diagonal, 2]))).toEqual([
      [1, 0],
      [0, 4],
    ]);
    expect(
      plain(
        expression('sqrtm', [
          matrixSparse([
            [4, 0],
            [0, 9],
          ]),
        ])
      )
    ).toEqual([
      [2, 0],
      [0, 3],
    ]);
    expect(plain(expression('sylvester', [diagonal, diagonal, identity]))).toEqual([
      [0.5, 0],
      [0, 0.25],
    ]);
  });
});
