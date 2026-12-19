import { invokeRuntime } from '../helpers/runtime-call.js';
import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { evaluate, matrix, pickRandom, sparse } from '../../dist/index.js';

it('returns one scalar for a single draw and keeps storage for counted draws', () => {
  const rows = [
    [4, 5],
    [6, 7],
  ];
  for (const input of [
    matrix(rows),
    sparse(rows),
    DenseMatrix.fromArray(rows),
    SparseMatrix.fromDense(DenseMatrix.fromArray(rows)),
  ]) {
    const weights = [
      [0, 0],
      [1, 0],
    ];
    expect(pickRandom(input, { weights })).toBe(6);
    const draws = pickRandom(input, { weights, number: 2 });
    expect(pickRandom(input, 2, matrix(weights)).toArray()).toEqual(draws.toArray());
    expect(draws.constructor).toBe(input.constructor);
    expect(draws.toArray()).toEqual(
      'storage' in input && input.storage() === 'dense' ? [6, 6] : [[6], [6]]
    );
    const rowDraws = invokeRuntime(evaluate, 'pickRandom(x,opts)', {
      x: input,
      opts: { weights: [0, 1], number: 2, elementWise: false },
    }) as typeof draws;
    expect(rowDraws.constructor).toBe(input.constructor);
    expect(rowDraws.toArray()).toEqual([
      [6, 7],
      [6, 7],
    ]);
    expect(pickRandom(input, 0).toArray()).toEqual([]);
  }
});
