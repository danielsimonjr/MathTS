import { expect, it } from 'vitest';
import { evaluate, matrix, rankdata, sparse, zscore } from '../../../dist/index.js';

it('assigns mean ranks to ties in dense rows and sparse columns', () => {
  expect(rankdata(matrix([[4, 1, 1]]))).toEqual(matrix([[3, 1.5, 1.5]]));
  const x = sparse([[4], [1], [1]]);
  expect(evaluate('rankdata(x)', { x })).toEqual(sparse([[3], [1.5], [1.5]]));
  expect(rankdata(new Float64Array([4, 1, 1]))).toEqual([3, 1.5, 1.5]);
});

it('standardizes matrix vectors using the population standard deviation', () => {
  const x = sparse([[1, 3]]);
  expect(zscore(x)).toEqual(sparse([[-1, 1]]));
  expect(evaluate('zscore(x)', { x })).toEqual(sparse([[-1, 1]]));
  expect(() =>
    zscore(
      matrix([
        [1, 2],
        [3, 4],
      ])
    )
  ).toThrow(/vector/);
});
