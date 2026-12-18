import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { astar, evaluate, matrix, monteCarloIntegrate } from '../../src/index.js';

it('integrates over a matrix of bounds with the same coordinates and seeded estimate', () => {
  const f = ([x, y]: number[]) => x + 2 * y;
  const options = { n: 32, seed: 19 };
  const bounds = [
    [0, 2],
    [1, 3],
  ] as const;
  const expected = monteCarloIntegrate(f, bounds, options);
  const dense = DenseMatrix.fromArray(bounds.map((row) => [...row]));
  for (const box of [matrix(dense.toArray()), dense, SparseMatrix.fromDense(dense)]) {
    expect(monteCarloIntegrate(f, box, options)).toEqual(expected);
    expect(evaluate('monteCarloIntegrate(f, box, options)', { f, box, options })).toEqual(expected);
  }
  expect(() => monteCarloIntegrate(f, DenseMatrix.fromArray([[0, 1, 2]]))).toThrow(/two endpoints/);
});

it('passes a scoped heuristic and matrix adjacency to A-star', () => {
  const graph = [
    [0, 2, 5],
    [0, 0, 1],
    [0, 0, 0],
  ];
  const h = (i: number) => [2, 1, 0][i];
  const adj = SparseMatrix.fromDense(DenseMatrix.fromArray(graph));
  expect(evaluate('astar(adj, 0, 2, h)', { adj, h })).toEqual(astar(graph, 0, 2, h));
});
