import { expect, it } from 'vitest';
import { interpn, evaluate, matrix, sparse } from '../../../dist/index.js';

it('interpolates a boxed three-dimensional value grid at sparse query points', () => {
  const axes = [
      [0, 1],
      [0, 1],
      [0, 1],
    ],
    values = [
      [
        [0, 1],
        [2, 3],
      ],
      [
        [4, 5],
        [6, 7],
      ],
    ];
  const query = [
    [0.5, 0.5, 0.5],
    [1, 0, 1],
  ];
  expect(interpn(axes, matrix(values), query)).toEqual([3.5, 5]);
  const scope = { a: matrix(axes), v: matrix(values), q: sparse(query) };
  expect(interpn(scope.a, scope.v, scope.q)).toEqual(sparse([[3.5], [5]]));
  expect(evaluate('interpn(a,v,q)', scope)).toEqual(sparse([[3.5], [5]]));
});
